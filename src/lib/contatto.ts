/** Testi e opzioni del modulo di contatto, condivisi tra modulo e server. */

export const OPZIONI_MUTUO = [
  { valore: "no", etichetta: "No" },
  { valore: "si", etichetta: "Sì, da chiedere" },
  { valore: "approvato", etichetta: "Già approvato" },
] as const;

export const OPZIONI_TEMPI = [
  { valore: "subito", etichetta: "Subito" },
  { valore: "3_mesi", etichetta: "Entro 3 mesi" },
  { valore: "6_mesi_e_oltre", etichetta: "Tra 6 mesi o più" },
] as const;

/** Il testo del consenso viene salvato con il contatto, esattamente come mostrato. */
/** Dopo questi mesi i contatti vengono cancellati (job pianificato nel database). */
export const CONSERVAZIONE_MESI = 12;

export function testoConsenso(agenzia: string): string {
  return `Accetto che ${agenzia} usi questi dati solo per ricontattarmi su questo immobile. Posso chiederne la cancellazione in qualsiasi momento.`;
}

export type EsitoContatto =
  | { stato: "inizio" }
  | { stato: "inviato" }
  | {
      stato: "errore";
      messaggio: string;
      campi?: Partial<Record<"nome" | "recapito" | "email" | "consenso", string>>;
      /** Valori inviati, per rimetterli nel modulo (React lo svuota dopo l'invio). */
      valori?: Record<string, string>;
    };
