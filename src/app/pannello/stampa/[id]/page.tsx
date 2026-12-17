import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BottoneStampa } from "@/components/pannello/BottoneStampa";
import { stileBottone } from "@/components/pannello/stili";
import { datiCondivisione, qrSvg } from "@/lib/pannello/condivisione";

export const metadata = { title: "Foglio da stampare · Pannello", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Misure in mm, così il foglio esce uguale da qualsiasi stampante. */
const FORMATI = {
  a4: { pagina: "A4", larghezza: 210, altezza: 297, qr: 120, titolo: 13, testo: 5.6, margine: 18 },
  a5: { pagina: "A5", larghezza: 148, altezza: 210, qr: 86, titolo: 9.5, testo: 4.1, margine: 12 },
} as const;

async function Foglio({ params, searchParams }: PageProps<"/pannello/stampa/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const q = await searchParams;
  const da = typeof q.da === "string" ? q.da : null;
  const chiave = q.formato === "a5" ? "a5" : "a4";
  const f = FORMATI[chiave];

  const dati = await datiCondivisione(id, da);
  if (!dati) notFound();
  const svg = await qrSvg(dati.link);
  const linkLeggibile = dati.link.replace(/^https?:\/\//, "");
  const mm = (n: number) => `${n}mm`;

  return (
    <>
      <style>{`@page { size: ${f.pagina} portrait; margin: 0 } @media print { html, body { background: #fff !important } }`}</style>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3 print:hidden">
        <div className="flex flex-col">
          <span className="font-semibold text-stone-900">Foglio {f.pagina} · {dati.titolo}</span>
          <span className="text-sm text-stone-600">
            Nella finestra di stampa scegli il formato {f.pagina}, scala 100% e nessun margine.
            {!dati.online && " Attenzione: l'immobile non è online, il link non funziona ancora."}
          </span>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/pannello/stampa/${id}?formato=${chiave === "a4" ? "a5" : "a4"}${da ? `&da=${encodeURIComponent(da)}` : ""}`}
            className={stileBottone("secondario")}
          >
            Passa ad {chiave === "a4" ? "A5" : "A4"}
          </Link>
          <BottoneStampa />
        </div>
      </div>

      <div className="flex justify-center bg-stone-200 py-8 print:block print:bg-white print:p-0">
        <article
          className="flex flex-col items-center justify-between bg-white text-center text-stone-900 shadow-lg print:shadow-none"
          style={{ width: mm(f.larghezza), height: mm(f.altezza), padding: mm(f.margine), breakAfter: "avoid" }}
        >
          <header className="flex w-full flex-col items-center" style={{ gap: mm(f.testo * 0.5) }}>
            {dati.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={dati.logo} alt={dati.agenzia} style={{ height: mm(f.testo * 2.2) }} />
            ) : (
              <span className="font-semibold tracking-wide text-[#0F5F5C] uppercase" style={{ fontSize: mm(f.testo * 0.8) }}>
                {dati.agenzia}
              </span>
            )}
            <h1 className="leading-tight font-bold" style={{ fontSize: mm(f.titolo) }}>
              Visita guidata
            </h1>
            <p className="leading-snug text-stone-700" style={{ fontSize: mm(f.testo) }}>
              {dati.titolo}
              <br />
              {dati.localita}
            </p>
          </header>

          <div
            role="img"
            aria-label={`QR code per ${linkLeggibile}`}
            style={{ width: mm(f.qr), height: mm(f.qr) }}
            className="[&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />

          <footer className="flex w-full flex-col items-center" style={{ gap: mm(f.testo * 0.5) }}>
            <p className="leading-snug font-semibold" style={{ fontSize: mm(f.testo * 1.15) }}>
              Inquadra il codice con la fotocamera del telefono
            </p>
            <p className="leading-snug text-stone-700" style={{ fontSize: mm(f.testo * 0.85) }}>
              Foto stanza per stanza e una guida che risponde alle tue domande sulla casa, a qualsiasi ora.
            </p>
            <p className="font-mono break-all text-stone-600" style={{ fontSize: mm(f.testo * 0.7) }}>
              {linkLeggibile}
            </p>
            <p className="text-stone-700" style={{ fontSize: mm(f.testo * 0.8) }}>
              Ti segue {dati.agente}
            </p>
          </footer>
        </article>
      </div>
    </>
  );
}

export default function PaginaStampa(props: PageProps<"/pannello/stampa/[id]">) {
  return (
    <Suspense fallback={<p className="p-6 text-stone-500">Caricamento…</p>}>
      <Foglio {...props} />
    </Suspense>
  );
}
