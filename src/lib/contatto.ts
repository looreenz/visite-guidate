/** Testi e opzioni del modulo di contatto, condivisi tra modulo e server. */

import { LINGUA_BASE, type Lingua } from "./i18n/lingue";
import { testiPagina } from "./i18n/pagina";

/**
 * I valori sono quelli salvati nel database (lead.mortgage): non cambiarli.
 * Le etichette sono quelle del pannello; il visitatore le vede nella sua lingua (i18n/pagina).
 */
export const OPZIONI_MUTUO = [
  { valore: "approvato", etichetta: "Già approvato" },
  { valore: "in_corso", etichetta: "Richiesta in corso" },
  { valore: "si", etichetta: "Non ancora chiesto" },
  { valore: "no", etichetta: "Non serve" },
] as const;

/** I valori sono quelli salvati nel database (lead.timing): non cambiarli. */
export const OPZIONI_TEMPI = [
  { valore: "subito", etichetta: "Subito" },
  { valore: "3_mesi", etichetta: "Entro 3 mesi" },
  { valore: "6_mesi_e_oltre", etichetta: "Più avanti" },
] as const;

export const OPZIONI_VENDITA = [
  { valore: "si", etichetta: "Sì" },
  { valore: "no", etichetta: "No" },
] as const;

export type ValoreMutuo = (typeof OPZIONI_MUTUO)[number]["valore"];
export type ValoreTempi = (typeof OPZIONI_TEMPI)[number]["valore"];

/**
 * Risposte che la guida ha già sentito in chat e passa al modulo, già selezionate.
 * Il visitatore le vede e può cambiarle prima di inviare.
 */
export type Precompilati = {
  budget?: number;
  mutuo?: ValoreMutuo;
  tempi?: ValoreTempi;
  vendita?: "si" | "no";
  /** Quando vorrebbe la visita: AAAA-MM-GG e HH:MM. */
  giorno?: string;
  ora?: string;
};

/** Legge un budget scritto a mano ("450'000", "450.000", "450 000") come numero intero. */
export function leggiBudget(testo: string): number | null {
  const cifre = testo.replace(/[^\d]/g, "");
  if (!cifre || cifre.length > 9) return null;
  const n = Number(cifre);
  // Sotto mille è quasi certamente un'abbreviazione ("450k", "1,2 mio"): meglio non indovinare.
  return n >= 1000 ? n : null;
}

/** Dopo questi mesi i contatti vengono cancellati (job pianificato nel database). */
export const CONSERVAZIONE_MESI = 12;

/** Il testo del consenso viene salvato con il contatto, esattamente come mostrato e nella lingua mostrata. */
export function testoConsenso(agenzia: string, lingua: Lingua = LINGUA_BASE): string {
  return testiPagina(lingua).consenso(agenzia);
}

export type EsitoContatto =
  | { stato: "inizio" }
  /** `visita` è il giorno e l'ora proposti, già scritti nella lingua del visitatore. */
  | { stato: "inviato"; visita?: string }
  | {
      stato: "errore";
      messaggio: string;
      campi?: Partial<Record<"nome" | "recapito" | "email" | "consenso" | "quando", string>>;
      /** Valori inviati, per rimetterli nel modulo (React lo svuota dopo l'invio). */
      valori?: Record<string, string>;
    };
