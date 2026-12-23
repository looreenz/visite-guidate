import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  tool,
  toUIMessageStream,
} from "ai";
import { after } from "next/server";
import { z } from "zod";
import { conAgente, getImmobile } from "@/lib/immobile";
import {
  MAX_MESSAGGI,
  MODELLO_GUIDA,
  OPZIONI_GATEWAY_UE,
  promptDiSistema,
} from "@/lib/guida";
import { RISPOSTE_SENTITE, riconosciVisita, type MessaggioChat } from "@/lib/visitaInChat";
import { supabaseServer } from "@/lib/supabase/server";
import { impronta, traQuanto, verifica, type NomeLimite } from "@/lib/limiti";
import { contaDomanda } from "@/lib/statistiche";
import { linguaO, type Lingua } from "@/lib/i18n/lingue";
import { testiPagina } from "@/lib/i18n/pagina";

export const maxDuration = 30;

const IN_LINGUA: Record<Lingua, string> = { it: "in italiano", es: "in spagnolo", en: "in inglese" };

export async function POST(req: Request) {
  const {
    messages,
    slug,
    da,
    stanza,
    lingua: chiesta,
  }: { messages: MessaggioChat[]; slug: string; da?: string; stanza?: string; lingua?: string } =
    await req.json();
  const lingua = linguaO(chiesta);
  const t = testiPagina(lingua);

  const trovato = await getImmobile(slug, lingua);
  if (!trovato) {
    return Response.json({ errore: "Immobile non trovato" }, { status: 404 });
  }
  if (messages.length > MAX_MESSAGGI) {
    return Response.json(
      {
        errore: "Conversazione troppo lunga",
        messaggio: t.conversazioneLunga,
        contatto: true,
      },
      { status: 429 },
    );
  }

  const ip = impronta(req.headers);
  const limite = await verifica([
    ["chatIpMinuto", ip],
    ["chatIpOra", ip],
    ["chatImmobileOra", trovato.slug],
    ["chatGiorno", "sito"],
  ]);
  if (!limite.ok) {
    console.warn(`[limiti] chat bloccata da ${limite.nome} su ${trovato.slug}`);
    return Response.json(
      {
        errore: "Troppe richieste",
        messaggio: messaggioLimite(limite.nome, limite.riprovaTraSecondi, lingua),
        contatto: true,
      },
      { status: 429, headers: { "Retry-After": String(limite.riprovaTraSecondi) } },
    );
  }
  // Per il report al proprietario: si conta l'argomento della domanda, il testo non si salva.
  const domanda = messages.at(-1);
  if (domanda?.role === "user") {
    const testo = domanda.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ");
    after(() => contaDomanda(req, trovato.id, testo));
  }

  // La guida nomina l'agente che ha condiviso il link (?da=), se è dell'agenzia.
  const immobile = conAgente(trovato, typeof da === "string" ? da : null);

  // Chi chiede una visita vede sempre il modulo, qualunque cosa scriva la guida. Se non ha chiesto
  // altro, la guida non risponde: la frase accanto al pulsante è fissa (GuidaChat).
  const visita = await riconosciVisita(
    await convertToModelMessages(messages),
    !!messages.at(-2)?.parts.some((p) => p.type === "data-visita"),
  );
  if (visita && !visita.resto) {
    return createUIMessageStreamResponse({
      stream: createUIMessageStream<MessaggioChat>({
        execute: ({ writer }) => writer.write({ type: "data-visita", data: visita.dati }),
      }),
    });
  }

  const result = streamText({
    model: MODELLO_GUIDA,
    system: promptDiSistema(
      immobile,
      typeof stanza === "string" ? immobile.stanze.find((st) => st.id === stanza) : undefined,
    ),
    // Le richieste di visita a cui ha già risposto il sito restano fuori: la guida le riprenderebbe.
    messages: await convertToModelMessages(
      messages
        .filter((m, i) => !soloVisita(m) && !soloVisita(messages[i + 1]))
        // Della visita si occupa il sito: la guida riceve solo il resto del messaggio.
        .map((m, i, tutti) =>
          visita?.resto && i === tutti.length - 1
            ? { ...m, parts: [{ type: "text" as const, text: visita.resto }] }
            : m,
        ),
    ),
    maxOutputTokens: 400,
    providerOptions: OPZIONI_GATEWAY_UE,
    stopWhen: isStepCount(3),
    tools: {
      segnala_domanda: tool({
        description:
          "Registra una domanda a cui non sai rispondere con i dati dell'immobile, così l'agente può rispondere.",
        inputSchema: z.object({
          // L'agenzia legge le domande nel pannello, nella lingua in cui scrive i testi dell'immobile.
          domanda: z
            .string()
            .describe(
              `La domanda del visitatore, tradotta ${IN_LINGUA[immobile.originale]} se l'ha scritta in un'altra lingua`,
            ),
        }),
        execute: async ({ domanda }) => {
          // L'agenzia la vede nel pannello; se ci risponde, la guida userà la risposta.
          const { error } = await supabaseServer().rpc("registra_domanda", {
            p_property_id: immobile.id,
            p_text: domanda,
          });
          if (error) console.error(`[domanda senza risposta] ${immobile.slug}:`, error.message);
          return { registrata: !error };
        },
      }),
      apri_contatto: tool({
        description:
          "Mostra al visitatore il modulo per lasciare i suoi dati all'agente (richiamata, offerta). Non serve per le visite.",
        inputSchema: z.object({
          motivo: z.string().describe("Perché il visitatore vuole il contatto"),
          ...RISPOSTE_SENTITE,
        }),
        execute: async () => ({ mostrato: true }),
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: createUIMessageStream<MessaggioChat>({
      execute: ({ writer }) => {
        if (visita) writer.write({ type: "data-visita", data: visita.dati });
        writer.merge(toUIMessageStream({ stream: result.stream }));
      },
    }),
  });
}

/** Una risposta con il solo modulo della visita, senza testo della guida. */
function soloVisita(m?: MessaggioChat): boolean {
  return m?.role === "assistant" && m.parts.every((p) => p.type === "data-visita");
}

/** Cosa legge il visitatore quando supera un limite della chat. */
function messaggioLimite(nome: NomeLimite, secondi: number, lingua: Lingua): string {
  const t = testiPagina(lingua);
  if (nome === "chatIpMinuto") return t.troppoVeloce(traQuanto(secondi, lingua));
  if (nome === "chatIpOra") return t.troppeDomande(traQuanto(secondi, lingua));
  // Limite dell'immobile o di tutto il sito: non dipende dal visitatore.
  return t.guidaOccupata;
}
