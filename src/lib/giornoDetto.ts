/** Dal giorno come lo dice una persona («lunedì prossimo», «il 4 gennaio») alla sua data. */

import { giorniPossibili, giornoEOra } from "./visita";

const SETTIMANA = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"] as const;
export const GIORNI_DETTI = ["oggi", "domani", "dopodomani", ...SETTIMANA] as const;

export type GiornoDetto = {
  nome?: (typeof GIORNI_DETTI)[number];
  /** Giorno del mese, se l'ha detto: 28. */
  numero?: number;
  /** Mese, se l'ha detto: da 1 a 12. */
  mese?: number;
};

const SETTIMANA_PROSSIMA =
  /settimana prossima|prossima settimana|next week|semana que viene|pr[oó]xima semana|semana pr[oó]xima|semaine prochaine|nächste woche/i;
const PROSSIMO = /prossim|\bnext\b|pr[oó]xim|que viene|prochain|nächste/i;

const GIORNO_MS = 86_400_000;
const piu = (giorno: string, n: number) =>
  new Date(Date.parse(`${giorno}T00:00:00Z`) + n * GIORNO_MS).toISOString().slice(0, 10);
const nellaSettimana = (giorno: string) => new Date(`${giorno}T00:00:00Z`).getUTCDay();

/**
 * La data (AAAA-MM-GG) del giorno detto, o undefined se non si capisce o è troppo avanti.
 * Il modello dice solo quale parola ha sentito: a contare i giorni sbaglia spesso.
 */
export function dataDetta(detto: GiornoDetto, messaggio: string, adesso = new Date()): string | undefined {
  const oggi = giornoEOra(adesso).giorno;
  const { max } = giorniPossibili(adesso);
  const { nome, numero, mese } = detto;

  if (nome === "oggi") return oggi;
  if (nome === "domani") return piu(oggi, 1);
  if (nome === "dopodomani") return piu(oggi, 2);
  const voluto = nome ? SETTIMANA.indexOf(nome) : -1;

  // «Lunedì 4 gennaio»: vale il numero, se quel giorno è davvero un lunedì. Altrimenti il numero
  // è probabilmente l'ora («lunedì alle 15»), e vale il nome.
  if (numero) {
    for (let g = oggi; g <= max; g = piu(g, 1)) {
      if (Number(g.slice(8)) !== numero || (mese && Number(g.slice(5, 7)) !== mese)) continue;
      if (voluto < 0 || nellaSettimana(g) === voluto) return g;
      break;
    }
  }
  if (voluto < 0) return undefined;

  const questo = nellaSettimana(oggi);
  if (SETTIMANA_PROSSIMA.test(messaggio)) {
    // La settimana comincia di lunedì.
    return piu(oggi, 7 - ((questo + 6) % 7) + ((voluto + 6) % 7));
  }
  const tra = (voluto - questo + 7) % 7 || 7;
  // Di martedì, «mercoledì prossimo» non è domani.
  return piu(oggi, tra === 1 && PROSSIMO.test(messaggio) ? 8 : tra);
}
