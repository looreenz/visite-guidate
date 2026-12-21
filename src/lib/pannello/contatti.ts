import { leggiBudget } from "@/lib/contatto";
import type { Lingua } from "@/lib/i18n/lingue";
import { testiPagina } from "@/lib/i18n/pagina";
import { testiPannello } from "@/lib/i18n/pannello";
import { calcolaInteresse, ordineFascia, type Interesse } from "@/lib/interesse";

/** Gli stati di un contatto nel pannello, nell'ordine in cui di solito si passa. */
export const STATI_CONTATTO = ["nuovo", "contattato", "chiuso"] as const;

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
  lingua: Lingua,
): string[] {
  const t = testiPannello(lingua).contatti;
  // Le risposte del modulo con le stesse parole che ha visto il compratore.
  const modulo = testiPagina(lingua);
  const mutuo = c.mortgage && c.mortgage in modulo.mutuo ? modulo.mutuo[c.mortgage as keyof typeof modulo.mutuo] : null;
  const tempi = c.timing && c.timing in modulo.tempi ? modulo.tempi[c.timing as keyof typeof modulo.tempi] : null;
  const budget =
    c.budget_max != null
      ? `${t.budgetMax}: ${valuta} ${new Intl.NumberFormat("de-CH").format(c.budget_max)}`.replace("  ", " ")
      : c.budget
        ? `${t.budget}: ${c.budget}`
        : null;
  return [
    budget,
    mutuo ? (c.mortgage === "no" ? t.senzaMutuo : `${t.mutuo}: ${mutuo.toLowerCase()}`) : null,
    tempi ? `${t.comprare}: ${tempi.toLowerCase()}` : null,
    c.must_sell == null ? null : c.must_sell ? t.deveVendere : t.nienteDaVendere,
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
>(contatti: T[], prezzi: Map<string, Prezzo>, lingua: Lingua): (T & { interesse: Interesse })[] {
  return contatti
    .map((c) => ({
      ...c,
      interesse: calcolaInteresse(
        // I contatti arrivati prima delle domande del modulo hanno il budget scritto a mano.
        { ...c, budget_max: c.budget_max ?? (c.budget ? leggiBudget(c.budget) : null) },
        prezzi.get(c.property_id)?.importo ?? null,
        lingua,
      ),
    }))
    .sort((a, b) => ordineFascia(a.interesse.fascia) - ordineFascia(b.interesse.fascia));
}

/** Link per chiamare: tiene solo cifre e il +. */
export function linkTelefono(telefono: string): string {
  return `tel:${telefono.replace(/[^\d+]/g, "")}`;
}
