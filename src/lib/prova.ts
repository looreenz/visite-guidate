/** Modulo "Voglio provarlo" della pagina per le agenzie: tipi condivisi tra modulo e server. */

export type CampoProva = "nome" | "agenzia" | "email" | "telefono" | "localita" | "messaggio";

export type EsitoProva =
  | { stato: "inizio" }
  | { stato: "inviato" }
  | {
      stato: "errore";
      messaggio: string;
      campi?: Partial<Record<CampoProva, string>>;
      /** Valori inviati, per rimetterli nel modulo (React lo svuota dopo l'invio). */
      valori?: Partial<Record<CampoProva, string>>;
    };
