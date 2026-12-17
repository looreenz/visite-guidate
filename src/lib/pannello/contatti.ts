import { OPZIONI_MUTUO, OPZIONI_TEMPI } from "@/lib/contatto";

/** Gli stati di un contatto nel pannello, nell'ordine in cui di solito si passa. */
export const STATI_CONTATTO = [
  { valore: "nuovo", etichetta: "Nuovo" },
  { valore: "contattato", etichetta: "Contattato" },
  { valore: "chiuso", etichetta: "Chiuso" },
] as const;

/** Le risposte facoltative del modulo, come etichette brevi da mostrare all'agente. */
export function etichetteContatto(c: {
  budget: string | null;
  mortgage: string | null;
  timing: string | null;
}): string[] {
  const mutuo = OPZIONI_MUTUO.find((o) => o.valore === c.mortgage);
  const tempi = OPZIONI_TEMPI.find((o) => o.valore === c.timing);
  return [
    c.budget ? `Budget: ${c.budget}` : null,
    mutuo ? (mutuo.valore === "no" ? "Senza mutuo" : `Mutuo: ${mutuo.etichetta.toLowerCase()}`) : null,
    tempi ? `Comprare: ${tempi.etichetta.toLowerCase()}` : null,
  ].filter((x): x is string => !!x);
}
