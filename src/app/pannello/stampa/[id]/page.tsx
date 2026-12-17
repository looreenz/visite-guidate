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
  if (q.tipo === "stanze") return <CartelliStanze id={id} da={da} a4={chiave === "a4"} dati={dati} />;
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

type Dati = NonNullable<Awaited<ReturnType<typeof datiCondivisione>>>;

/** Cartello A5 di una stanza: misure in mm per un A5 (148 × 210), scalate per stare in 4 su un A4. */
async function Cartello({ dati, indice, scala }: { dati: Dati; indice: number; scala: number }) {
  const stanza = dati.stanze[indice];
  const svg = await qrSvg(stanza.link);
  const mm = (n: number) => `${n * scala}mm`;
  const leggibile = stanza.link.replace(/^https?:\/\//, "");
  return (
    <article
      className="flex flex-col overflow-hidden bg-white text-center text-stone-900"
      style={{ width: mm(148), height: mm(210) }}
    >
      <header className="flex items-center justify-between" style={{ padding: `${mm(10)} ${mm(11)} 0`, height: mm(18) }}>
        {dati.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dati.logo} alt={dati.agenzia} style={{ height: mm(8) }} />
        ) : (
          <span className="font-semibold tracking-wide text-[#0F5F5C] uppercase" style={{ fontSize: mm(3.4) }}>
            {dati.agenzia}
          </span>
        )}
        <span className="font-semibold text-stone-700" style={{ fontSize: mm(3.4) }}>
          {dati.titolo} · Stanza {indice + 1} di {dati.stanze.length}
        </span>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center" style={{ gap: mm(4), padding: `0 ${mm(11)}` }}>
        <div className="flex flex-col items-center">
          <span className="font-semibold tracking-[0.06em] text-[#0F5F5C] uppercase" style={{ fontSize: mm(4) }}>
            Sei in
          </span>
          <h1 className="leading-[1.05] font-extrabold tracking-tight" style={{ fontSize: mm(stanza.nome.length > 12 ? 11 : 15) }}>
            {stanza.nome}
          </h1>
        </div>
        <div
          role="img"
          aria-label={`QR code per ${leggibile}`}
          className="rounded-[5mm] border-[0.8mm] border-[#0F5F5C] [&>svg]:h-full [&>svg]:w-full"
          style={{ width: mm(70), height: mm(70), padding: mm(3) }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="font-bold" style={{ fontSize: mm(5.6) }}>
          Inquadra con la fotocamera
        </p>
        <p className="text-stone-700" style={{ fontSize: mm(3.4) }}>
          Foto e racconto della stanza · Fai domande · Fatti richiamare
        </p>
      </div>
      <footer
        className="flex items-center justify-between bg-[#0F5F5C] text-left text-white"
        style={{ height: mm(24), padding: `0 ${mm(11)}`, gap: mm(4) }}
      >
        <span className="flex flex-col leading-snug">
          <span className="font-bold" style={{ fontSize: mm(3.6) }}>Assistente AI di {dati.agenzia}</span>
          <span style={{ fontSize: mm(2.8) }}>Risponde solo con i dati verificati dall&apos;agenzia</span>
        </span>
        <span className="text-right break-all" style={{ fontSize: mm(2.6), maxWidth: mm(55) }}>
          Senza fotocamera?
          <br />
          {leggibile}
        </span>
      </footer>
    </article>
  );
}

/** Un cartello per ogni stanza approvata: uno per foglio A5, o 4 per foglio A4 (da tagliare). */
function CartelliStanze({ id, da, a4, dati }: { id: string; da: string | null; a4: boolean; dati: Dati }) {
  const pagina = a4 ? "A4" : "A5";
  const fogli: number[][] = [];
  const perFoglio = a4 ? 4 : 1;
  for (let i = 0; i < dati.stanze.length; i += perFoglio) {
    fogli.push(dati.stanze.slice(i, i + perFoglio).map((_, j) => i + j));
  }
  // In 4 per A4 ogni cartello è un A6 (105 × 148,5 mm): l'A5 scalato.
  const scala = a4 ? Math.min(105 / 148, 148.5 / 210) : 1;
  const qda = da ? `&da=${encodeURIComponent(da)}` : "";

  return (
    <>
      <style>{`@page { size: ${pagina} portrait; margin: 0 } @media print { html, body { background: #fff !important } }`}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3 print:hidden">
        <div className="flex flex-col">
          <span className="font-semibold text-stone-900">
            Cartelli per stanza · {dati.titolo} · {dati.stanze.length} stanze, {fogli.length} {fogli.length === 1 ? "foglio" : "fogli"} {pagina}
          </span>
          <span className="text-sm text-stone-600">
            Nella finestra di stampa scegli il formato {pagina}, scala 100% e nessun margine.
            {a4 && " Poi taglia lungo le linee tratteggiate."}
            {!dati.online && " Attenzione: l'immobile non è online, i link non funzionano ancora."}
          </span>
        </div>
        <div className="flex gap-2">
          <Link href={`/pannello/stampa/${id}?tipo=stanze&formato=${a4 ? "a5" : "a4"}${qda}`} className={stileBottone("secondario")}>
            {a4 ? "Uno per A5" : "4 per A4"}
          </Link>
          <BottoneStampa />
        </div>
      </div>

      {dati.stanze.length === 0 ? (
        <p className="p-8 text-center text-stone-600">Nessuna stanza approvata: approva il testo delle stanze per avere i cartelli.</p>
      ) : (
        <div className="flex flex-col items-center gap-8 bg-stone-200 py-8 print:block print:bg-white print:p-0">
          {fogli.map((foglio, n) => (
            <div
              key={n}
              className={`bg-white shadow-lg print:shadow-none ${a4 ? "grid grid-cols-2 grid-rows-2" : ""}`}
              style={{
                width: a4 ? "210mm" : "148mm",
                height: a4 ? "297mm" : "210mm",
                breakAfter: n < fogli.length - 1 ? "page" : "auto",
              }}
            >
              {foglio.map((i) => (
                <div key={i} className={a4 ? "flex items-center justify-center overflow-hidden outline-[0.2mm] outline-stone-300 outline-dashed" : ""}>
                  <Cartello dati={dati} indice={i} scala={scala} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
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
