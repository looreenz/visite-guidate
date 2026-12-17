/** Risultato di un'azione del pannello, mostrato sotto il modulo. */
export type Esito = { ok: boolean; messaggio: string } | null;

export const fatto = (messaggio = "Salvato"): Esito => ({ ok: true, messaggio });
export const errore = (messaggio: string): Esito => ({ ok: false, messaggio });

export function campo(fd: FormData, k: string): string {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
}
