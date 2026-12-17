/** Solo i loghi in public/ per ora: il caricamento dal pannello non c'è ancora. */
export function urlLogo(percorso: string | null | undefined): string | undefined {
  return percorso?.startsWith("/") ? percorso : undefined;
}
