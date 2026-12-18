import type { Fascia, Interesse } from "@/lib/interesse";

export const PALLINO: Record<Fascia, string> = {
  caldo: "bg-red-600",
  tiepido: "bg-amber-500",
  freddo: "bg-sky-600",
};

/** Colore del testo della fascia accanto al nome, su fondo bianco. */
export const TESTO_FASCIA: Record<Fascia, string> = {
  caldo: "text-red-800",
  tiepido: "text-amber-800",
  freddo: "text-sky-800",
};

const STILE_FASCIA: Record<Fascia, string> = {
  caldo: "bg-red-50 text-red-900",
  tiepido: "bg-amber-50 text-amber-900",
  freddo: "bg-sky-50 text-sky-900",
};

export function Pallino({ fascia, className = "" }: { fascia: Fascia; className?: string }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${PALLINO[fascia]} ${className}`} />;
}

/** La fascia con il suo motivo, sempre visibile; il dettaglio dei punti si apre a richiesta. */
export function FasciaInteresse({ interesse: i }: { interesse: Interesse }) {
  return (
    <details className={`group rounded-xl px-4 py-3 ${STILE_FASCIA[i.fascia]}`}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1">
        <span className="flex items-center gap-1.5 font-bold">
          <Pallino fascia={i.fascia} />
          {i.etichetta}
        </span>
        <span>{i.perche}</span>
        <span className="ml-auto text-xs font-semibold underline underline-offset-2 group-open:hidden">Perché?</span>
      </summary>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {i.motivi.map((m) => (
          <li key={m.testo} className="flex gap-2">
            <span aria-hidden className="w-4 font-bold">{m.positivo ? "✓" : "–"}</span>
            <span>
              {m.testo}
              <span className="sr-only">{m.positivo ? " (conta)" : " (non conta)"}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs opacity-80">
        {i.punti} punti su 6, calcolati con regole fisse dalle risposte del modulo: budget in linea con il prezzo 2,
        mutuo approvato o non serve 2, compra entro 3 mesi 1, nessuna casa da vendere prima 1. Caldo da 5, tiepido da 3.
        Serve a decidere chi richiamare prima, non a scartare qualcuno.
      </p>
    </details>
  );
}
