import "server-only";

import { isStepCount, streamText, tool, type ModelMessage } from "ai";
import { z } from "zod";
import { MODELLO_GUIDA, OPZIONI_GATEWAY_UE, promptDiSistema } from "./guida";
import type { Lingua } from "./i18n/lingue";
import type { Immobile, Stanza } from "./immobile";
import { RISPOSTE_SENTITE } from "./visitaInChat";

const IN_LINGUA: Record<Lingua, string> = { it: "in italiano", es: "in spagnolo", en: "in inglese" };

/**
 * La risposta della guida, con le sue regole e i suoi strumenti. La usano la chat del sito e la
 * prova automatica (prove/guida.ts): così si prova proprio quello che legge il visitatore.
 */
export function rispostaGuida({
  immobile,
  stanza,
  messaggi,
  registraDomanda,
}: {
  immobile: Immobile;
  stanza?: Stanza;
  messaggi: ModelMessage[];
  /** Salva per l'agenzia una domanda senza risposta. Falso se non ci è riuscita. */
  registraDomanda: (domanda: string) => Promise<boolean>;
}) {
  return streamText({
    model: MODELLO_GUIDA,
    system: promptDiSistema(immobile, stanza),
    messages: messaggi,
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
        execute: async ({ domanda }) => ({ registrata: await registraDomanda(domanda) }),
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
}
