import type { Json } from "@/lib/database.types";

/** Per ora il pannello scrive solo in italiano; i testi restano per lingua. */
export const LINGUA = "it";

export function testo(valore: Json | null | undefined): string {
  if (valore && typeof valore === "object" && !Array.isArray(valore)) {
    const t = valore[LINGUA];
    if (typeof t === "string") return t;
  }
  return "";
}

/** Il testo in una lingua, altrimenti l'italiano (per i fogli da stampare). */
export function testoIn(valore: Json | null | undefined, lingua: string): string {
  if (valore && typeof valore === "object" && !Array.isArray(valore)) {
    const t = valore[lingua];
    if (typeof t === "string" && t) return t;
  }
  return testo(valore);
}

export function elenco(valore: Json | null | undefined): string[] {
  if (valore && typeof valore === "object" && !Array.isArray(valore)) {
    const t = valore[LINGUA];
    if (Array.isArray(t)) return t.filter((x): x is string => typeof x === "string");
  }
  return [];
}

/**
 * Sostituisce il testo italiano. Se cambia, le traduzioni (es, en) si tolgono: non
 * corrispondono più e il visitatore vedrebbe un testo vecchio. Finché mancano, la pagina
 * mostra l'italiano. Se il testo resta uguale, le traduzioni restano.
 */
export function conTesto(valore: Json | null | undefined, nuovo: string): { [k: string]: Json } {
  const base = valore && typeof valore === "object" && !Array.isArray(valore) ? valore : {};
  if (testo(valore) !== nuovo) return { [LINGUA]: nuovo };
  return { ...(base as { [k: string]: Json }), [LINGUA]: nuovo };
}

export function conElenco(valore: Json | null | undefined, nuovo: string[]): { [k: string]: Json } {
  const base = valore && typeof valore === "object" && !Array.isArray(valore) ? valore : {};
  if (JSON.stringify(elenco(valore)) !== JSON.stringify(nuovo)) return { [LINGUA]: nuovo };
  return { ...(base as { [k: string]: Json }), [LINGUA]: nuovo };
}

/** Righe non vuote di un campo di testo, una per riga. */
export function righe(s: string): string[] {
  return s
    .split("\n")
    .map((r) => r.trim())
    .filter(Boolean);
}

/** "Casa al lago, Lugano" → "casa-al-lago-lugano". */
export function slugDa(...parti: string[]): string {
  return parti
    .join(" ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export const FORMATO_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Numero scritto da una persona: "485.000", "1'250'000", "148,5", "485000".
 * Restituisce null se non è un numero.
 */
export function numero(s: string): number | null {
  let t = s.replace(/[\s'’]/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/** Una relazione uno-a-uno di Supabase può arrivare come oggetto o come elenco. */
export function uno<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}
