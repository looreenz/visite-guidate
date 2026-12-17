import {
  convertToModelMessages,
  createUIMessageStreamResponse,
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
} from "@/lib/guida";

export const maxDuration = 30;

export async function POST(req: Request) {
  const {
    messages,
    slug,
    da,
  }: { messages: UIMessage[]; slug: string; da?: string } = await req.json();

  const trovato = await getImmobile(slug);
  if (!trovato) {
    return Response.json({ errore: "Immobile non trovato" }, { status: 404 });
  }
  if (messages.length > MAX_MESSAGGI) {
    return Response.json(
      { errore: "Conversazione troppo lunga", contatto: true },
      { status: 429 },
    );
  }
  // La guida nomina l'agente che ha condiviso il link (?da=), se è dell'agenzia.
  const immobile = conAgente(trovato, typeof da === "string" ? da : null);

  const result = streamText({
    model: MODELLO_GUIDA,
    system: promptDiSistema(immobile),
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 400,
    providerOptions: OPZIONI_GATEWAY_UE,
    stopWhen: isStepCount(3),
    tools: {
      segnala_domanda: tool({
        description:
          "Registra una domanda a cui non sai rispondere con i dati dell'immobile, così l'agente può rispondere.",
        inputSchema: z.object({
          domanda: z.string().describe("La domanda del visitatore"),
        }),
        execute: async ({ domanda }) => {
          // Per ora solo nel log: la tabella delle domande senza risposta arriva con Supabase.
          console.log(`[domanda senza risposta] ${immobile.slug}: ${domanda}`);
          return { registrata: true };
        },
      }),
      apri_contatto: tool({
        description:
          "Mostra al visitatore il modulo per lasciare i suoi dati all'agente (richiamata, offerta, visita).",
        inputSchema: z.object({
          motivo: z.string().describe("Perché il visitatore vuole il contatto"),
        }),
        execute: async () => ({ mostrato: true }),
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
