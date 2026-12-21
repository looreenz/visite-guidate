import type { Json } from "@/lib/database.types";
import { LINGUE, type Lingua } from "@/lib/i18n/lingue";

/**
 * I testi dell'agenzia stanno per lingua ({"it": "...", "es": "...", "en": "..."}).
 * Ogni immobile ha la sua lingua originale (property.language): quella in cui l'agenzia
 * scrive e approva i testi. Le altre due le scrive l'AI.
 */

function perLingua(valore: Json | null | undefined): { [k: string]: Json | undefined } | null {
  return valore && typeof valore === "object" && !Array.isArray(valore) ? valore : null;
}

/**
 * Il testo in una lingua. Se manca, quello di un'altra lingua (prima l'italiano, poi le
 * altre): per esempio dopo che l'agenzia ha cambiato la lingua originale dell'immobile.
 */
export function testo(valore: Json | null | undefined, lingua: Lingua): string {
  const v = perLingua(valore);
  if (!v) return "";
  for (const l of [lingua, ...LINGUE]) {
    const t = v[l];
    if (typeof t === "string" && t.trim()) return t;
  }
  return "";
}

export function elenco(valore: Json | null | undefined, lingua: Lingua): string[] {
  const v = perLingua(valore);
  if (!v) return [];
  for (const l of [lingua, ...LINGUE]) {
    const t = v[l];
    if (Array.isArray(t) && t.length > 0) return t.filter((x): x is string => typeof x === "string");
  }
  return [];
}

/** Il testo scritto proprio in quella lingua, senza ripieghi (per i campi delle traduzioni). */
export function soloIn(valore: Json | null | undefined, lingua: string, comeElenco = false): string {
  const t = perLingua(valore)?.[lingua];
  if (comeElenco) return Array.isArray(t) ? t.filter((x) => typeof x === "string").join("\n") : "";
  return typeof t === "string" ? t : "";
}

/**
 * Sostituisce il testo originale. Se cambia, le traduzioni si tolgono: non corrispondono
 * più e il visitatore vedrebbe un testo vecchio. Finché mancano, la pagina mostra
 * l'originale. Se il testo resta uguale, le traduzioni restano.
 */
export function conTesto(valore: Json | null | undefined, nuovo: string, lingua: Lingua): { [k: string]: Json } {
  const base = perLingua(valore) ?? {};
  if (testo(valore, lingua) !== nuovo || base[lingua] === undefined) return { [lingua]: nuovo };
  return { ...(base as { [k: string]: Json }), [lingua]: nuovo };
}

export function conElenco(valore: Json | null | undefined, nuovo: string[], lingua: Lingua): { [k: string]: Json } {
  const base = perLingua(valore) ?? {};
  if (JSON.stringify(elenco(valore, lingua)) !== JSON.stringify(nuovo) || base[lingua] === undefined) {
    return { [lingua]: nuovo };
  }
  return { ...(base as { [k: string]: Json }), [lingua]: nuovo };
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
