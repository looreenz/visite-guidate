import type { TestiPannello } from "@/lib/i18n/pannello";
import type { Fascia, Interesse } from "@/lib/interesse";

export const PALLINO: Record<Fascia, string> = {
  caldo: "bg-caldo",
  tiepido: "bg-tiepido",
  freddo: "bg-freddo",
};

/** Colore del testo della fascia accanto al nome, su fondo bianco. */
export const TESTO_FASCIA: Record<Fascia, string> = {
  caldo: "text-caldo-testo",
  tiepido: "text-tiepido-testo",
  freddo: "text-freddo-testo",
};

const STILE_FASCIA: Record<Fascia, string> = {
  caldo: "bg-caldo-fondo text-caldo-su-fondo",
  tiepido: "bg-tiepido-fondo text-tiepido-su-fondo",
  freddo: "bg-freddo-fondo text-freddo-su-fondo",
};

export function Pallino({ fascia, className = "" }: { fascia: Fascia; className?: string }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${PALLINO[fascia]} ${className}`} />;
}

/** La fascia con il suo motivo, sempre visibile; il dettaglio dei punti si apre a richiesta. */
export function FasciaInteresse({ interesse: i, t }: { interesse: Interesse; t: TestiPannello }) {
  return (
    <details className={`group rounded-controllo px-4 py-3 ${STILE_FASCIA[i.fascia]}`}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1">
        <span className="flex items-center gap-1.5 font-bold">
          <Pallino fascia={i.fascia} />
          {i.etichetta}
        </span>
        <span>{i.perche}</span>
        <span className="ml-auto text-xs font-semibold underline underline-offset-2 group-open:hidden">{t.interesse.perche}</span>
      </summary>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {i.motivi.map((m) => (
          <li key={m.testo} className="flex gap-2">
            <span aria-hidden className="w-4 font-bold">{m.positivo ? "✓" : "–"}</span>
            <span>
              {m.testo}
              <span className="sr-only">{m.positivo ? t.interesse.conta : t.interesse.nonConta}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs opacity-80">
        {t.interesse.spiega(i.punti)}
      </p>
    </details>
  );
}
