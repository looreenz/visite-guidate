/** Come mostrare l'elenco degli immobili: la scelta resta in un cookie. */
export const COOKIE_VISTA = "vista_immobili";
export type Vista = "schede" | "tabella";

export function vistaDa(parametro: unknown, cookie: string | undefined): Vista {
  if (parametro === "schede" || parametro === "tabella") return parametro;
  return cookie === "tabella" ? "tabella" : "schede";
}
