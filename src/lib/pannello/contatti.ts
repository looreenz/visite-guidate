import { leggiBudget, OPZIONI_MUTUO, OPZIONI_TEMPI } from "@/lib/contatto";
import { calcolaInteresse, ordineFascia, type Interesse } from "@/lib/interesse";

/** Gli stati di un contatto nel pannello, nell'ordine in cui di solito si passa. */
export const STATI_CONTATTO = [
  { valore: "nuovo", etichetta: "Nuovo" },
  { valore: "contattato", etichetta: "Contattato" },
  { valore: "chiuso", etichetta: "Chiuso" },
] as const;

/** Le risposte facoltative del modulo, come etichette brevi da mostrare all'agente. */
export function etichetteContatto(
  c: {
    budget: string | null;
    budget_max: number | null;
    mortgage: string | null;
    timing: string | null;
    must_sell: boolean | null;
  },
  valuta: string,
): string[] {
  const mutuo = OPZIONI_MUTUO.find((o) => o.valore === c.mortgage);
  const tempi = OPZIONI_TEMPI.find((o) => o.valore === c.timing);
  const budget =
    c.budget_max != null
      ? `Budget max: ${valuta} ${new Intl.NumberFormat("de-CH").format(c.budget_max)}`.replace("  ", " ")
      : c.budget
        ? `Budget: ${c.budget}`
        : null;
  return [
    budget,
    mutuo ? (mutuo.valore === "no" ? "Senza mutuo" : `Mutuo: ${mutuo.etichetta.toLowerCase()}`) : null,
    tempi ? `Comprare: ${tempi.etichetta.toLowerCase()}` : null,
    c.must_sell == null ? null : c.must_sell ? "Deve prima vendere casa" : "Nessuna casa da vendere",
  ].filter((x): x is string => !!x);
}

/** Il prezzo di un immobile, per confrontarlo con il budget di chi chiede. */
export type Prezzo = { importo: number; valuta: string } | null;

type Scheda = { price_amount: number | null; price_currency: string | null };

/** Il prezzo dalla scheda dati di un immobile letta con `fact_sheet (price_amount, price_currency)`. */
export function prezzoDa(
  scheda: Scheda | Scheda[] | null | undefined,
): Prezzo {
  const s = Array.isArray(scheda) ? scheda[0] : scheda;
  return s && s.price_amount != null ? { importo: Number(s.price_amount), valuta: s.price_currency ?? "" } : null;
}

/**
 * Aggiunge a ogni contatto la fascia di interesse, calcolata con regole fisse (src/lib/interesse.ts)
 * sul prezzo attuale, e li ordina: prima i caldi, poi tiepidi e freddi. Dentro la fascia l'ordine
 * resta quello ricevuto (di solito dal più recente). Nessuno è nascosto.
 */
export function valutaContatti<
  T extends {
    property_id: string;
    budget: string | null;
    budget_max: number | null;
    mortgage: string | null;
    timing: string | null;
    must_sell: boolean | null;
  },
>(contatti: T[], prezzi: Map<string, Prezzo>): (T & { interesse: Interesse })[] {
  return contatti
    .map((c) => ({
      ...c,
      interesse: calcolaInteresse(
        // I contatti arrivati prima delle domande del modulo hanno il budget scritto a mano.
        { ...c, budget_max: c.budget_max ?? (c.budget ? leggiBudget(c.budget) : null) },
        prezzi.get(c.property_id)?.importo ?? null,
      ),
    }))
    .sort((a, b) => ordineFascia(a.interesse.fascia) - ordineFascia(b.interesse.fascia));
}

/** Link per chiamare: tiene solo cifre e il +. */
export function linkTelefono(telefono: string): string {
  return `tel:${telefono.replace(/[^\d+]/g, "")}`;
}
