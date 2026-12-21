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

import { LINGUA_BASE, type Lingua } from "@/lib/i18n/lingue";

/** Sotto questa quota del prezzo il budget non è in linea. */
export const QUOTA_BUDGET = 0.9;

export const FASCE = [
  { valore: "caldo", etichetta: "Caldo", plurale: "Caldi", da: 5 },
  { valore: "tiepido", etichetta: "Tiepido", plurale: "Tiepidi", da: 3 },
  { valore: "freddo", etichetta: "Freddo", plurale: "Freddi", da: 0 },
] as const;

export type Fascia = (typeof FASCE)[number]["valore"];

/** Le parole del calcolo, per il pannello (nella sua lingua) e per l'email all'agente (italiano). */
const PAROLE = {
  it: {
    fasce: { caldo: ["Caldo", "Caldi"], tiepido: ["Tiepido", "Tiepidi"], freddo: ["Freddo", "Freddi"] },
    budgetNonIndicato: "budget non indicato",
    budgetInLinea: "budget in linea con il prezzo",
    budgetSotto: (p: number) => `budget ${p}% sotto il prezzo`,
    mutuoApprovato: "mutuo approvato",
    senzaMutuo: "compra senza mutuo",
    mutuoInCorso: "mutuo in corso, non ancora confermato",
    mutuoDaChiedere: "mutuo non ancora chiesto",
    mutuoNonIndicato: "mutuo non indicato",
    subito: "vuole comprare subito",
    treMesi: "compra entro 3 mesi",
    piuAvanti: "compra più avanti",
    tempiNonIndicati: "tempi non indicati",
    nienteDaVendere: "nessuna casa da vendere prima",
    deveVendere: "deve prima vendere casa",
    venditaNonDetta: "non ha detto se deve vendere casa",
    nessunaRisposta: "non ha risposto alle domande",
    mancanti: (n: number) => `${n} risposte mancanti`,
  },
  es: {
    fasce: { caldo: ["Caliente", "Calientes"], tiepido: ["Templado", "Templados"], freddo: ["Frío", "Fríos"] },
    budgetNonIndicato: "presupuesto no indicado",
    budgetInLinea: "presupuesto acorde al precio",
    budgetSotto: (p: number) => `presupuesto un ${p}% por debajo del precio`,
    mutuoApprovato: "hipoteca aprobada",
    senzaMutuo: "compra sin hipoteca",
    mutuoInCorso: "hipoteca en trámite, aún sin confirmar",
    mutuoDaChiedere: "hipoteca aún no solicitada",
    mutuoNonIndicato: "hipoteca no indicada",
    subito: "quiere comprar ya",
    treMesi: "compra en 3 meses",
    piuAvanti: "compra más adelante",
    tempiNonIndicati: "plazos no indicados",
    nienteDaVendere: "ninguna casa que vender antes",
    deveVendere: "antes tiene que vender su casa",
    venditaNonDetta: "no ha dicho si tiene que vender su casa",
    nessunaRisposta: "no ha respondido a las preguntas",
    mancanti: (n: number) => `${n} respuestas sin contestar`,
  },
  en: {
    fasce: { caldo: ["Hot", "Hot"], tiepido: ["Warm", "Warm"], freddo: ["Cold", "Cold"] },
    budgetNonIndicato: "budget not given",
    budgetInLinea: "budget in line with the price",
    budgetSotto: (p: number) => `budget ${p}% below the price`,
    mutuoApprovato: "mortgage approved",
    senzaMutuo: "buying without a mortgage",
    mutuoInCorso: "mortgage in progress, not yet confirmed",
    mutuoDaChiedere: "mortgage not yet applied for",
    mutuoNonIndicato: "mortgage not given",
    subito: "wants to buy now",
    treMesi: "buying within 3 months",
    piuAvanti: "buying later on",
    tempiNonIndicati: "timing not given",
    nienteDaVendere: "no home to sell first",
    deveVendere: "must sell a home first",
    venditaNonDetta: "didn't say whether they must sell a home",
    nessunaRisposta: "didn't answer the questions",
    mancanti: (n: number) => `${n} answers missing`,
  },
} satisfies Record<Lingua, unknown>;

/** Il nome della fascia (al plurale per i filtri) nella lingua indicata. */
export function nomeFascia(f: Fascia, lingua: Lingua, plurale = false): string {
  return PAROLE[lingua].fasce[f][plurale ? 1 : 0];
}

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
  lingua: Lingua = LINGUA_BASE,
): Interesse {
  const p = PAROLE[lingua];
  const motivi: (Motivo & { punti: number; mancante?: true })[] = [];

  if (c.budget_max == null) {
    motivi.push({ testo: p.budgetNonIndicato, positivo: false, punti: 0, mancante: true });
  } else if (prezzo && c.budget_max >= prezzo * QUOTA_BUDGET) {
    motivi.push({ testo: p.budgetInLinea, positivo: true, punti: 2 });
  } else if (prezzo) {
    const sotto = Math.round((1 - c.budget_max / prezzo) * 100);
    motivi.push({ testo: p.budgetSotto(sotto), positivo: false, punti: 0 });
  }

  if (c.mortgage === "approvato") {
    motivi.push({ testo: p.mutuoApprovato, positivo: true, punti: 2 });
  } else if (c.mortgage === "no") {
    motivi.push({ testo: p.senzaMutuo, positivo: true, punti: 2 });
  } else if (c.mortgage === "in_corso") {
    motivi.push({ testo: p.mutuoInCorso, positivo: false, punti: 0 });
  } else if (c.mortgage === "si") {
    motivi.push({ testo: p.mutuoDaChiedere, positivo: false, punti: 0 });
  } else {
    motivi.push({ testo: p.mutuoNonIndicato, positivo: false, punti: 0, mancante: true });
  }

  if (c.timing === "subito" || c.timing === "3_mesi") {
    motivi.push({ testo: c.timing === "subito" ? p.subito : p.treMesi, positivo: true, punti: 1 });
  } else if (c.timing === "6_mesi_e_oltre") {
    motivi.push({ testo: p.piuAvanti, positivo: false, punti: 0 });
  } else {
    motivi.push({ testo: p.tempiNonIndicati, positivo: false, punti: 0, mancante: true });
  }

  if (c.must_sell === false) {
    motivi.push({ testo: p.nienteDaVendere, positivo: true, punti: 1 });
  } else if (c.must_sell === true) {
    motivi.push({ testo: p.deveVendere, positivo: false, punti: 0 });
  } else {
    motivi.push({ testo: p.venditaNonDetta, positivo: false, punti: 0, mancante: true });
  }

  const punti = motivi.reduce((s, m) => s + m.punti, 0);
  const f = FASCE.find((x) => punti >= x.da) ?? FASCE[FASCE.length - 1];

  const positivi = motivi.filter((m) => m.positivo).map((m) => m.testo);
  // Le risposte mancanti contano meno di un "no" esplicito: si dicono alla fine, in una frase.
  const mancanti = motivi.filter((m) => m.mancante);
  const negativi = motivi.filter((m) => !m.positivo && !m.mancante).map((m) => m.testo);

  let perche: string;
  if (mancanti.length === motivi.length) {
    perche = p.nessunaRisposta;
  } else if (f.valore === "caldo") {
    perche = positivi.join(", ");
  } else {
    const mancano =
      mancanti.length === 0 ? [] : [mancanti.length === 1 ? mancanti[0].testo : p.mancanti(mancanti.length)];
    perche = [...negativi, ...mancano].join(", ");
  }

  return {
    punti,
    fascia: f.valore,
    etichetta: nomeFascia(f.valore, lingua),
    motivi: motivi.map(({ testo, positivo }) => ({ testo, positivo })),
    perche,
  };
}

/** Per ordinare: prima i caldi, poi i tiepidi, poi i freddi. */
export function ordineFascia(f: Fascia): number {
  return FASCE.findIndex((x) => x.valore === f);
}
