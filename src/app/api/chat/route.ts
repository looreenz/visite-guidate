import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  hasToolCall,
  isStepCount,
  streamText,
  tool,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { conAgente, getImmobile } from "@/lib/immobile";
import {
  MAX_MESSAGGI,
  MODELLO_GUIDA,
  OPZIONI_GATEWAY_UE,
  promptDiSistema,
  prossimiGiorni,
} from "@/lib/guida";
import { OPZIONI_MUTUO, OPZIONI_TEMPI } from "@/lib/contatto";
import { supabaseServer } from "@/lib/supabase/server";
import { impronta, traQuanto, verifica, type NomeLimite } from "@/lib/limiti";
import { linguaO, type Lingua } from "@/lib/i18n/lingue";
import { testiPagina } from "@/lib/i18n/pagina";

export const maxDuration = 30;

/**
 * Solo quello che il visitatore ha detto lui in chat: il modulo lo mostra già selezionato e
 * lui può cambiarlo prima di inviare.
 */
const RISPOSTE_SENTITE = {
  budget: z
    .number()
    .positive()
    .optional()
    .describe("Budget massimo, solo se il visitatore l'ha detto in chat, in cifre"),
  mutuo: z
    .enum(OPZIONI_MUTUO.map((o) => o.valore))
    .optional()
    .describe(
      "Solo se il visitatore l'ha detto: approvato = mutuo già approvato, in_corso = richiesta in corso, si = gli serve ma non l'ha ancora chiesto, no = non gli serve",
    ),
  tempi: z
    .enum(OPZIONI_TEMPI.map((o) => o.valore))
    .optional()
    .describe("Solo se il visitatore l'ha detto: subito, 3_mesi = entro 3 mesi, 6_mesi_e_oltre = più avanti"),
  vendita: z
    .enum(["si", "no"])
    .optional()
    .describe("Solo se il visitatore l'ha detto: deve prima vendere una casa per comprare?"),
};

const IN_LINGUA: Record<Lingua, string> = { it: "in italiano", es: "in spagnolo", en: "in inglese" };

export async function POST(req: Request) {
  const {
    messages,
    slug,
    da,
    stanza,
    lingua: chiesta,
  }: { messages: UIMessage[]; slug: string; da?: string; stanza?: string; lingua?: string } =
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
  // La guida nomina l'agente che ha condiviso il link (?da=), se è dell'agenzia.
  const immobile = conAgente(trovato, typeof da === "string" ? da : null);

  const giorni = prossimiGiorni();

  const result = streamText({
    model: MODELLO_GUIDA,
    system: promptDiSistema(
      immobile,
      typeof stanza === "string" ? immobile.stanze.find((st) => st.id === stanza) : undefined,
    ),
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 400,
    providerOptions: OPZIONI_GATEWAY_UE,
    // Dopo apri_visita la guida tace: la frase accanto al bottone è fissa (GuidaChat), così non
    // può dire che la visita è fissata quando il compratore non ha ancora inviato niente.
    stopWhen: [isStepCount(3), hasToolCall("apri_visita")],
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
          "Mostra al visitatore il modulo per lasciare i suoi dati all'agente (richiamata, offerta). Per una visita usa apri_visita.",
        inputSchema: z.object({
          motivo: z.string().describe("Perché il visitatore vuole il contatto"),
          ...RISPOSTE_SENTITE,
        }),
        execute: async () => ({ mostrato: true }),
      }),
      apri_visita: tool({
        description:
          "Mostra al visitatore il modulo per proporre giorno e ora di una visita alla casa. Non fissa la visita: la conferma l'agente.",
        inputSchema: z.object({
          giorno: z
            .enum([...giorni.keys()])
            .optional()
            .describe("Giorno proposto, solo se il visitatore l'ha detto. Se è più avanti di questi, non passarlo"),
          ora: z
            .string()
            .optional()
            .describe("Ora proposta, solo se il visitatore l'ha detta, come HH:MM (24 ore)"),
          ...RISPOSTE_SENTITE,
        }),
        execute: async ({ giorno }) => ({ mostrato: true, giorno: giorno && giorni.get(giorno) }),
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}

/** Cosa legge il visitatore quando supera un limite della chat. */
function messaggioLimite(nome: NomeLimite, secondi: number, lingua: Lingua): string {
  const t = testiPagina(lingua);
  if (nome === "chatIpMinuto") return t.troppoVeloce(traQuanto(secondi, lingua));
  if (nome === "chatIpOra") return t.troppeDomande(traQuanto(secondi, lingua));
  // Limite dell'immobile o di tutto il sito: non dipende dal visitatore.
  return t.guidaOccupata;
}
