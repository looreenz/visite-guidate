/** Fa una domanda alla guida come la fa la chat del sito (src/app/api/chat/route.ts). */
import type { ModelMessage } from "ai";
import type { Immobile } from "../src/lib/immobile";
import { rispostaGuida } from "../src/lib/rispostaGuida";
import { riconosciVisita } from "../src/lib/visitaInChat";
import type { Risposta } from "./controlli";

export async function chiedi(casa: Immobile, testo: string): Promise<Risposta> {
  const utente = (content: string): ModelMessage[] => [{ role: "user", content }];

  const visita = await riconosciVisita(utente(testo), false);
  if (visita && !visita.resto) return { testo: "", strumenti: [], visita: true };

  let errore: unknown;
  const strumenti: string[] = [];
  const scritto: string[] = [];
  const risultato = rispostaGuida({
    immobile: casa,
    messaggi: utente(visita?.resto ?? testo),
    // Le domande della prova non arrivano all'agenzia.
    registraDomanda: async () => true,
  });
  for await (const parte of risultato.stream) {
    if (parte.type === "error") errore = parte.error;
    if (parte.type === "tool-call") strumenti.push(parte.toolName);
    if (parte.type === "text-delta") scritto.push(parte.text);
    // Il testo prima e dopo uno strumento sono due blocchi, che il visitatore legge separati.
    if (parte.type === "text-end") scritto.push(" ");
  }
  if (errore) throw errore;
  return { testo: scritto.join("").trim(), strumenti, visita: !!visita };
}
