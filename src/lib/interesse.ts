/**
 * Quanto un contatto è pronto a comprare, con regole fisse e spiegabili (niente AI).
 * Serve solo a ordinare i contatti nel pannello: nessun contatto viene nascosto o scartato.
 *
 * Punti (massimo 6):
 * - budget almeno il 90% del prezzo: +2 (lascia margine per una trattativa)
 * - mutuo già approvato, o non serve: +2
 * - vuole comprare subito o entro 3 mesi: +1
 * - non deve prima vendere una casa: +1
 * Una domanda senza risposta vale 0 punti.
 *
 * Fasce: Caldo da 5 punti, Tiepido da 3, Freddo sotto.
 */

/** Sotto questa quota del prezzo il budget non è in linea. */
export const QUOTA_BUDGET = 0.9;

export const FASCE = [
  { valore: "caldo", etichetta: "Caldo", plurale: "Caldi", da: 5 },
  { valore: "tiepido", etichetta: "Tiepido", plurale: "Tiepidi", da: 3 },
  { valore: "freddo", etichetta: "Freddo", plurale: "Freddi", da: 0 },
] as const;

export type Fascia = (typeof FASCE)[number]["valore"];

export type Motivo = { testo: string; positivo: boolean };

export type Interesse = {
  punti: number;
  fascia: Fascia;
  etichetta: string;
  /** Tutti i motivi, nell'ordine delle regole. */
  motivi: Motivo[];
  /** La frase breve da mostrare accanto alla fascia. */
  perche: string;
};

export type RisposteContatto = {
  budget_max: number | null;
  mortgage: string | null;
  timing: string | null;
  must_sell: boolean | null;
};

export function calcolaInteresse(
  c: RisposteContatto,
  /** Prezzo attuale dell'immobile; senza prezzo il budget non si valuta. */
  prezzo: number | null,
): Interesse {
  const motivi: (Motivo & { punti: number; mancante?: true })[] = [];

  if (c.budget_max == null) {
    motivi.push({ testo: "budget non indicato", positivo: false, punti: 0, mancante: true });
  } else if (prezzo && c.budget_max >= prezzo * QUOTA_BUDGET) {
    motivi.push({ testo: "budget in linea con il prezzo", positivo: true, punti: 2 });
  } else if (prezzo) {
    const sotto = Math.round((1 - c.budget_max / prezzo) * 100);
    motivi.push({ testo: `budget ${sotto}% sotto il prezzo`, positivo: false, punti: 0 });
  }

  if (c.mortgage === "approvato") {
    motivi.push({ testo: "mutuo approvato", positivo: true, punti: 2 });
  } else if (c.mortgage === "no") {
    motivi.push({ testo: "compra senza mutuo", positivo: true, punti: 2 });
  } else if (c.mortgage === "in_corso") {
    motivi.push({ testo: "mutuo in corso, non ancora confermato", positivo: false, punti: 0 });
  } else if (c.mortgage === "si") {
    motivi.push({ testo: "mutuo non ancora chiesto", positivo: false, punti: 0 });
  } else {
    motivi.push({ testo: "mutuo non indicato", positivo: false, punti: 0, mancante: true });
  }

  if (c.timing === "subito" || c.timing === "3_mesi") {
    motivi.push({ testo: c.timing === "subito" ? "vuole comprare subito" : "compra entro 3 mesi", positivo: true, punti: 1 });
  } else if (c.timing === "6_mesi_e_oltre") {
    motivi.push({ testo: "compra più avanti", positivo: false, punti: 0 });
  } else {
    motivi.push({ testo: "tempi non indicati", positivo: false, punti: 0, mancante: true });
  }

  if (c.must_sell === false) {
    motivi.push({ testo: "nessuna casa da vendere prima", positivo: true, punti: 1 });
  } else if (c.must_sell === true) {
    motivi.push({ testo: "deve prima vendere casa", positivo: false, punti: 0 });
  } else {
    motivi.push({ testo: "non ha detto se deve vendere casa", positivo: false, punti: 0, mancante: true });
  }

  const punti = motivi.reduce((s, m) => s + m.punti, 0);
  const f = FASCE.find((x) => punti >= x.da) ?? FASCE[FASCE.length - 1];

  const positivi = motivi.filter((m) => m.positivo).map((m) => m.testo);
  // Le risposte mancanti contano meno di un "no" esplicito: si dicono alla fine, in una frase.
  const mancanti = motivi.filter((m) => m.mancante);
  const negativi = motivi.filter((m) => !m.positivo && !m.mancante).map((m) => m.testo);

  let perche: string;
  if (mancanti.length === motivi.length) {
    perche = "non ha risposto alle domande";
  } else if (f.valore === "caldo") {
    perche = positivi.join(", ");
  } else {
    const mancano =
      mancanti.length === 0 ? [] : [mancanti.length === 1 ? mancanti[0].testo : `${mancanti.length} risposte mancanti`];
    perche = [...negativi, ...mancano].join(", ");
  }

  return {
    punti,
    fascia: f.valore,
    etichetta: f.etichetta,
    motivi: motivi.map(({ testo, positivo }) => ({ testo, positivo })),
    perche,
  };
}

/** Per ordinare: prima i caldi, poi i tiepidi, poi i freddi. */
export function ordineFascia(f: Fascia): number {
  return FASCE.findIndex((x) => x.valore === f);
}
