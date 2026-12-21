import "server-only";

import { generateText, Output } from "ai";
import { z } from "zod";
import type { Json } from "@/lib/database.types";
import { MODELLO_GUIDA, OPZIONI_GATEWAY_UE } from "@/lib/guida";
import { LINGUE, type Lingua } from "@/lib/i18n/lingue";

/** Le due lingue in cui il pannello traduce i testi scritti nella lingua originale. */
export function altre(originale: Lingua): Lingua[] {
  return LINGUE.filter((l) => l !== originale);
}

/** Testi da tradurre, per nome: un testo o un elenco (le note, le domande suggerite). */
export type DaTradurre = Record<string, string | string[]>;
export type Tradotti<T extends DaTradurre> = Partial<Record<Lingua, { [K in keyof T]: T[K] }>>;

const DA: Record<Lingua, string> = { it: "dall'italiano", es: "dallo spagnolo", en: "dall'inglese" };
const A: Record<Lingua, string> = { it: "all'italiano", es: "allo spagnolo (Spagna)", en: "all'inglese" };

function sistema(da: Lingua): string {
  const [a, b] = altre(da);
  return `Traduci ${DA[da]} ${A[a]} e ${A[b]} i testi di un'agenzia immobiliare, che il compratore legge sulla pagina dell'immobile. Le chiavi della risposta sono i codici delle lingue: "${a}" e "${b}".

# Regole

1. Traduzione fedele: stesso senso, niente aggiunte, niente omissioni, niente abbellimenti. «Coperta per metà» resta «a metà», «circa 38 m²» resta «circa».
2. Numeri, importi, misure, anni, classi energetiche e nomi propri restano identici.
3. Tono cordiale e semplice, come l'originale. Niente markdown.
4. Per un elenco, traduci ogni voce: stesso numero di voci, nello stesso ordine.
5. Termini immobiliari usuali: «locali» = «estancias» / «rooms», «spese» = «gastos» / «fees», «mutuo» = «hipoteca» / «mortgage», «posto auto» = «plaza de garaje» / «parking space».
6. Rispondi solo con l'oggetto richiesto, con le stesse chiavi dei testi.`;
}

/**
 * Traduce nelle altre due lingue i testi appena approvati nella lingua originale.
 * Restituisce null se l'AI non risponde: l'originale resta valido e la pagina mostra quello.
 */
export async function traduci<T extends DaTradurre>(testi: T, da: Lingua): Promise<Tradotti<T> | null> {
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
      system: sistema(da),
      prompt: JSON.stringify(Object.fromEntries(voci)),
      output: Output.object({ schema: z.object(Object.fromEntries(altre(da).map((l) => [l, forma]))) }),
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
 * Il valore per lingua con l'originale e le traduzioni accanto. Senza traduzioni (o se
 * l'AI non ha risposto) resta solo l'originale, così non si vede niente di vecchio.
 */
export function conTraduzioni(
  originale: string | string[],
  tradotti: Tradotti<DaTradurre> | null,
  chiave: string,
  da: Lingua,
): { [k: string]: Json } {
  const valore: { [k: string]: Json } = { [da]: originale };
  if (!tradotti) return valore;
  for (const l of altre(da)) {
    const t = tradotti[l]?.[chiave];
    if (t !== undefined) valore[l] = t;
  }
  return valore;
}
