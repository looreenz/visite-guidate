import Image from "next/image";
import type { Foto } from "@/lib/immobile";
import type { PropsGuida } from "./GuidaChat";

type FotoGalleria = Foto & { didascalia: string };

type Props = PropsGuida & {
  galleria: FotoGalleria[];
  onApriGalleria: (indice: number) => void;
  onApriContatto: () => void;
};

/** Quante foto piccole stanno accanto alla principale nel mosaico. */
const MINIATURE = 4;

/**
 * La colonna di sinistra su computer (da 1024 px): foto, prezzo e scheda completa sempre in
 * vista, mentre la chat resta a destra. Sul telefono non si vede: lì c'è il layout chat-first.
 */
export function SchedaDesktop(props: Props) {
  const { galleria } = props;
  const principale = galleria[0];
  const altre = galleria.slice(1, 1 + MINIATURE);
  const nascoste = galleria.length - 1 - altre.length;

  // Le miniature riempiono la metà destra del mosaico: 1 la occupa tutta, 2 una riga ciascuna.
  const posto =
    altre.length === 1
      ? "col-span-2 row-span-2"
      : altre.length === 2
        ? "col-span-2"
        : "";

  return (
    <section
      aria-label="L'immobile"
      className="hidden min-h-0 flex-1 overflow-y-auto lg:block"
    >
      <div className="mx-auto flex max-w-[860px] flex-col gap-7 px-10 pt-6 pb-12">
        <header className="flex h-11 items-center justify-between">
          <div className="flex h-[30px] items-center rounded-md border border-dashed border-stone-400 px-2.5 text-[11px] font-bold tracking-wide text-stone-600">
            {props.agenzia.toUpperCase()}
          </div>
          <span
            className="flex h-11 min-w-14 items-center justify-center rounded-full border border-stone-300 px-3 text-sm font-semibold"
            aria-label="Lingua: italiano"
          >
            IT
          </span>
        </header>

        <div className="relative">
          {principale ? (
            <div className="grid h-[440px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-2xl">
              <button
                type="button"
                onClick={() => props.onApriGalleria(0)}
                aria-label={`Apri le foto in grande: ${principale.didascalia}`}
                className={`relative bg-[#E9E7E3] ${altre.length ? "col-span-2 row-span-2" : "col-span-4 row-span-2"}`}
              >
                <Image
                  src={principale.src}
                  alt={principale.alt}
                  fill
                  sizes="(min-width: 1024px) 430px, 0px"
                  className="object-cover transition-opacity hover:opacity-90"
                />
              </button>
              {altre.map((f, i) => (
                <button
                  key={f.src}
                  type="button"
                  onClick={() => props.onApriGalleria(i + 1)}
                  aria-label={`Apri le foto in grande: ${f.didascalia}`}
                  className={`relative bg-[#E9E7E3] ${posto}`}
                >
                  <Image
                    src={f.src}
                    alt={f.alt}
                    fill
                    sizes="(min-width: 1024px) 430px, 0px"
                    className="object-cover transition-opacity hover:opacity-90"
                  />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex h-[300px] items-center justify-center rounded-2xl bg-[#E9E7E3] text-[13px] text-stone-600">
              Foto principale
            </div>
          )}
          {props.demo && (
            <span className="pointer-events-none absolute top-3 left-3 rounded-[10px] bg-white/90 px-2 py-1 text-[11px] font-bold tracking-wide text-stone-700">
              IMMOBILE DI PROVA
            </span>
          )}
          {galleria.length > 1 && (
            <button
              type="button"
              onClick={() => props.onApriGalleria(0)}
              className="absolute right-3 bottom-3 flex h-10 items-center gap-1.5 rounded-[10px] bg-white px-3 text-[13px] font-semibold shadow-sm hover:bg-stone-50"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>
              {nascoste > 0
                ? `Tutte le foto (${galleria.length})`
                : `Vedi le foto (${galleria.length})`}
            </button>
          )}
        </div>

        <div className="flex items-end justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 text-[28px] leading-tight font-bold">
              {props.titolo}
            </h1>
            <span className="text-base text-stone-700">{props.localita}</span>
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <span className="text-[28px] leading-tight font-bold text-[var(--accento)]">
              {props.prezzo}
            </span>
            <span className="text-sm text-stone-700">{props.riassunto}</span>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="m-0 text-lg font-bold">Scheda dell&apos;immobile</h2>
          <div className="grid grid-cols-3 gap-2 xl:grid-cols-4">
            {props.dati.map((d) => (
              <div
                key={d.k}
                className="flex flex-col rounded-[10px] bg-stone-100 px-3 py-2.5"
              >
                <span className="text-xs text-stone-600">{d.k}</span>
                <span className="font-bold">{d.v}</span>
              </div>
            ))}
          </div>
          <span className="flex items-center gap-1.5 text-xs text-stone-700">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
            {props.verificato}
          </span>
        </div>

        <div className="flex items-center justify-between gap-6 rounded-2xl border border-stone-200 px-5 py-4">
          <div className="flex flex-col">
            <span className="font-semibold">
              Vuoi visitarla o hai altre domande?
            </span>
            <span className="text-sm text-stone-700">
              {props.agente} di {props.agenzia} ti ricontatta.
            </span>
          </div>
          <button
            type="button"
            onClick={props.onApriContatto}
            className="flex h-11 shrink-0 items-center rounded-full bg-[var(--accento)] px-[18px] text-sm font-semibold text-white hover:opacity-90"
          >
            Lascia i tuoi dati a {props.agente}
          </button>
        </div>
      </div>
    </section>
  );
}
