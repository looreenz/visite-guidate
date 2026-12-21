import "server-only";

import { generateText, Output } from "ai";
import { z } from "zod";
import type { Json } from "@/lib/database.types";
import { MODELLO_GUIDA, OPZIONI_GATEWAY_UE } from "@/lib/guida";
import { LINGUA } from "./testi";

/** Le lingue in cui il pannello traduce i testi italiani dell'agenzia. */
export const LINGUE_TRADOTTE = ["es", "en"] as const;
export type LinguaTradotta = (typeof LINGUE_TRADOTTE)[number];

/** Testi da tradurre, per nome: un testo o un elenco (le note, le domande suggerite). */
export type DaTradurre = Record<string, string | string[]>;
export type Tradotti<T extends DaTradurre> = Record<LinguaTradotta, { [K in keyof T]: T[K] }>;

const SISTEMA = `Traduci dall'italiano allo spagnolo (Spagna) e all'inglese i testi di un'agenzia immobiliare, che il compratore legge sulla pagina dell'immobile.

# Regole

1. Traduzione fedele: stesso senso, niente aggiunte, niente omissioni, niente abbellimenti. «Coperta per metà» resta «a metà», «circa 38 m²» resta «circa».
2. Numeri, importi, misure, anni, classi energetiche e nomi propri restano identici.
3. Tono cordiale e semplice, come l'originale. Niente markdown.
4. Per un elenco, traduci ogni voce: stesso numero di voci, nello stesso ordine.
5. Termini immobiliari usuali: «locali» = «estancias» / «rooms», «spese» = «gastos» / «fees», «mutuo» = «hipoteca» / «mortgage», «posto auto» = «plaza de garaje» / «parking space».
6. Rispondi solo con l'oggetto richiesto, con le stesse chiavi dei testi.`;

/**
 * Traduce in spagnolo e inglese i testi italiani appena approvati. Restituisce null se
 * l'AI non risponde: il testo italiano resta comunque valido e la pagina mostra quello.
 */
export async function traduci<T extends DaTradurre>(testi: T): Promise<Tradotti<T> | null> {
  const voci = Object.entries(testi).filter(([, v]) => (Array.isArray(v) ? v.length > 0 : v.trim()));
  if (voci.length === 0) return null;

  // Lo schema ripete la forma dei testi: un testo per i testi, un elenco per gli elenchi.
  const forma = z.object(
    Object.fromEntries(
      voci.map(([k, v]) => [k, Array.isArray(v) ? z.array(z.string()).length(v.length) : z.string()]),
    ),
  );
  try {
    const { output } = await generateText({
      model: MODELLO_GUIDA,
      system: SISTEMA,
      prompt: JSON.stringify(Object.fromEntries(voci)),
      output: Output.object({ schema: z.object({ es: forma, en: forma }) }),
      maxOutputTokens: 4000,
      providerOptions: OPZIONI_GATEWAY_UE,
    });
    return output as Tradotti<T>;
  } catch (e) {
    console.error("[pannello] traduzione:", e instanceof Error ? e.message : e);
    return null;
  }
}

/**
 * Il valore per lingua con l'italiano e le traduzioni accanto. Senza traduzioni (o se
 * l'AI non ha risposto) restano solo i testi italiani, così non si vede niente di vecchio.
 */
export function conTraduzioni(
  italiano: string | string[],
  tradotti: Tradotti<DaTradurre> | null,
  chiave: string,
): { [k: string]: Json } {
  const valore: { [k: string]: Json } = { [LINGUA]: italiano };
  if (!tradotti) return valore;
  for (const l of LINGUE_TRADOTTE) {
    const t = tradotti[l]?.[chiave];
    if (t !== undefined) valore[l] = t;
  }
  return valore;
}
