/**
 * Lingue del sito: pagine pubbliche (pagina dell'immobile e pagina per le agenzie) e
 * pannello dell'agenzia.
 */
export const LINGUE = ["it", "es", "en"] as const;
export type Lingua = (typeof LINGUE)[number];

/** La lingua dei dati verificati: i testi delle agenzie nascono in italiano. */
export const LINGUA_BASE: Lingua = "it";

/** Cookie con la lingua scelta dal visitatore nel selettore. */
export const COOKIE_LINGUA = "lingua";

/** Cookie con la lingua scelta nel pannello dell'agenzia, separata da quella delle pagine pubbliche. */
export const COOKIE_LINGUA_PANNELLO = "lingua_pannello";

export const NOMI_LINGUE: Record<Lingua, string> = {
  it: "Italiano",
  es: "Español",
  en: "English",
};

/** Formato di numeri, prezzi e date per ogni lingua. */
export const LOCALE: Record<Lingua, string> = {
  it: "it-IT",
  es: "es-ES",
  en: "en-GB",
};

export function isLingua(v: unknown): v is Lingua {
  return typeof v === "string" && (LINGUE as readonly string[]).includes(v);
}

/** La lingua indicata, se è una di quelle del sito; altrimenti l'italiano. */
export function linguaO(v: unknown): Lingua {
  return isLingua(v) ? v : LINGUA_BASE;
}

/**
 * La lingua per chi arriva da un indirizzo senza lingua (il QR stampato, un link vecchio):
 * prima quella scelta nel selettore, poi le lingue del browser in ordine di preferenza.
 * Chi non ha nessuna delle tre tra le preferite vede l'inglese; senza intestazione,
 * l'italiano.
 */
export function linguaPreferita(cookie: string | undefined, acceptLanguage: string | null): Lingua {
  if (isLingua(cookie)) return cookie;
  if (!acceptLanguage?.trim()) return LINGUA_BASE;
  const preferite = acceptLanguage
    .split(",")
    .map((parte) => {
      const [tag, ...param] = parte.trim().split(";");
      const q = param.find((p) => p.trim().startsWith("q="));
      return { lingua: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter((p) => p.lingua && p.q > 0)
    .sort((a, b) => b.q - a.q);
  return preferite.find((p) => isLingua(p.lingua))?.lingua as Lingua | undefined ?? "en";
}
