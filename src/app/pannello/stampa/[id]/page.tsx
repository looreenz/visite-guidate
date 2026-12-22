import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BottoneStampa } from "@/components/pannello/BottoneStampa";
import { stileBottone } from "@/components/stili";
import { testiFogli, type TestiFogli } from "@/lib/i18n/fogli";
import { linguaO } from "@/lib/i18n/lingue";
import type { TestiPannello } from "@/lib/i18n/pannello";
import { datiCondivisione, qrSvg } from "@/lib/pannello/condivisione";
import { pannelloIn } from "@/lib/pannello/lingua";

export async function generateMetadata() {
  const { t } = await pannelloIn();
  return { title: t.stampa.metaTitolo, robots: { index: false } };
}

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
  // I testi del foglio sono per i compratori, nella lingua scelta; i comandi sopra, in quella del pannello.
  const { t: tp, lingua: linguaPannello } = await pannelloIn();
  const lingua = typeof q.lingua === "string" ? linguaO(q.lingua) : linguaPannello;
  const tf = testiFogli(lingua);
  const t = tp.stampa;
  const parametri = `${da ? `&da=${encodeURIComponent(da)}` : ""}&lingua=${lingua}`;

  const dati = await datiCondivisione(id, da, lingua);
  if (!dati) notFound();
  if (q.tipo === "stanze") {
    return <CartelliStanze id={id} parametri={parametri} a4={chiave === "a4"} dati={dati} t={t} tf={tf} lingua={lingua} />;
  }
  const svg = await qrSvg(dati.link);
  const linkLeggibile = dati.link.replace(/^https?:\/\//, "");
  const mm = (n: number) => `${n}mm`;

  return (
    <>
      <style>{`@page { size: ${f.pagina} portrait; margin: 0 } @media print { html, body { background: #fff !important } }`}</style>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bordo bg-superficie px-4 py-3 print:hidden">
        <div className="flex flex-col">
          <span className="font-semibold text-testo">{t.foglio(f.pagina, dati.titolo)}</span>
          <span className="text-sm text-testo-tenue">
            {t.istruzioni(f.pagina)}
            {!dati.online && t.nonOnline}
          </span>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/pannello/stampa/${id}?formato=${chiave === "a4" ? "a5" : "a4"}${parametri}`}
            className={stileBottone("secondario")}
          >
            {t.passaA(chiave === "a4" ? "A5" : "A4")}
          </Link>
          <BottoneStampa etichetta={t.stampa} />
        </div>
      </div>

      <div className="flex justify-center bg-superficie-forte py-8 print:block print:bg-white print:p-0">
        <article
          lang={lingua}
          className="flex flex-col items-center justify-between bg-superficie text-center text-testo shadow-sopra print:shadow-none"
          style={{ width: mm(f.larghezza), height: mm(f.altezza), padding: mm(f.margine), breakAfter: "avoid" }}
        >
          <header className="flex w-full flex-col items-center" style={{ gap: mm(f.testo * 0.5) }}>
            {dati.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={dati.logo} alt={dati.agenzia} style={{ height: mm(f.testo * 2.2) }} />
            ) : (
              <span className="font-semibold tracking-wide text-accento uppercase" style={{ fontSize: mm(f.testo * 0.8) }}>
                {dati.agenzia}
              </span>
            )}
            <h1 className="leading-tight font-bold" style={{ fontSize: mm(f.titolo) }}>
              {tf.visitaGuidata}
            </h1>
            <p className="leading-snug text-testo-secondario" style={{ fontSize: mm(f.testo) }}>
              {dati.titolo}
              <br />
              {dati.localita}
            </p>
          </header>

          <div
            role="img"
            aria-label={tf.qrPer(linkLeggibile)}
            style={{ width: mm(f.qr), height: mm(f.qr) }}
            className="[&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />

          <footer className="flex w-full flex-col items-center" style={{ gap: mm(f.testo * 0.5) }}>
            <p className="leading-snug font-semibold" style={{ fontSize: mm(f.testo * 1.15) }}>
              {tf.inquadra}
            </p>
            <p className="leading-snug text-testo-secondario" style={{ fontSize: mm(f.testo * 0.85) }}>
              {tf.spiega}
            </p>
            <p className="font-mono break-all text-testo-tenue" style={{ fontSize: mm(f.testo * 0.7) }}>
              {linkLeggibile}
            </p>
            <p className="text-testo-secondario" style={{ fontSize: mm(f.testo * 0.8) }}>
              {tf.tiSegue(dati.agente)}
            </p>
          </footer>
        </article>
      </div>
    </>
  );
}

type Dati = NonNullable<Awaited<ReturnType<typeof datiCondivisione>>>;

/** Cartello A5 di una stanza: misure in mm per un A5 (148 × 210), scalate per stare in 4 su un A4. */
async function Cartello({ dati, indice, scala, tf }: { dati: Dati; indice: number; scala: number; tf: TestiFogli }) {
  const stanza = dati.stanze[indice];
  const svg = await qrSvg(stanza.link);
  const mm = (n: number) => `${n * scala}mm`;
  const leggibile = stanza.link.replace(/^https?:\/\//, "");
  return (
    <article
      className="flex flex-col overflow-hidden bg-superficie text-center text-testo"
      style={{ width: mm(148), height: mm(210) }}
    >
      <header className="flex items-center justify-between" style={{ padding: `${mm(10)} ${mm(11)} 0`, height: mm(18) }}>
        {dati.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dati.logo} alt={dati.agenzia} style={{ height: mm(8) }} />
        ) : (
          <span className="font-semibold tracking-wide text-accento uppercase" style={{ fontSize: mm(3.4) }}>
            {dati.agenzia}
          </span>
        )}
        <span className="font-semibold text-testo-secondario" style={{ fontSize: mm(3.4) }}>
          {dati.titolo} · {tf.stanzaDi(indice + 1, dati.stanze.length)}
        </span>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center" style={{ gap: mm(4), padding: `0 ${mm(11)}` }}>
        <div className="flex flex-col items-center">
          <span className="font-semibold tracking-[0.06em] text-accento uppercase" style={{ fontSize: mm(4) }}>
            {tf.seiIn}
          </span>
          <h1 className="leading-[1.05] font-extrabold tracking-tight" style={{ fontSize: mm(stanza.nome.length > 12 ? 11 : 15) }}>
            {stanza.nome}
          </h1>
        </div>
        <div
          role="img"
          aria-label={tf.qrPer(leggibile)}
          className="rounded-[5mm] border-[0.8mm] border-accento [&>svg]:h-full [&>svg]:w-full"
          style={{ width: mm(70), height: mm(70), padding: mm(3) }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="font-bold" style={{ fontSize: mm(5.6) }}>
          {tf.inquadraBreve}
        </p>
        <p className="text-testo-secondario" style={{ fontSize: mm(3.4) }}>
          {tf.cosaTrovi}
        </p>
      </div>
      <footer
        className="flex items-center justify-between bg-accento text-left text-su-accento"
        style={{ height: mm(24), padding: `0 ${mm(11)}`, gap: mm(4) }}
      >
        <span className="flex flex-col leading-snug">
          <span className="font-bold" style={{ fontSize: mm(3.6) }}>{tf.assistente(dati.agenzia)}</span>
          <span style={{ fontSize: mm(2.8) }}>{tf.soloDati}</span>
        </span>
        <span className="text-right break-all" style={{ fontSize: mm(2.6), maxWidth: mm(55) }}>
          {tf.senzaFotocamera}
          <br />
          {leggibile}
        </span>
      </footer>
    </article>
  );
}

/** Un cartello per ogni stanza approvata: uno per foglio A5, o 4 per foglio A4 (da tagliare). */
function CartelliStanze({
  id,
  parametri,
  a4,
  dati,
  t,
  tf,
  lingua,
}: {
  id: string;
  parametri: string;
  a4: boolean;
  dati: Dati;
  t: TestiPannello["stampa"];
  tf: TestiFogli;
  lingua: string;
}) {
  const pagina = a4 ? "A4" : "A5";
  const fogli: number[][] = [];
  const perFoglio = a4 ? 4 : 1;
  for (let i = 0; i < dati.stanze.length; i += perFoglio) {
    fogli.push(dati.stanze.slice(i, i + perFoglio).map((_, j) => i + j));
  }
  // In 4 per A4 ogni cartello è un A6 (105 × 148,5 mm): l'A5 scalato.
  const scala = a4 ? Math.min(105 / 148, 148.5 / 210) : 1;

  return (
    <>
      <style>{`@page { size: ${pagina} portrait; margin: 0 } @media print { html, body { background: #fff !important } }`}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bordo bg-superficie px-4 py-3 print:hidden">
        <div className="flex flex-col">
          <span className="font-semibold text-testo">
            {t.cartelli(dati.titolo, dati.stanze.length, fogli.length, pagina)}
          </span>
          <span className="text-sm text-testo-tenue">
            {t.istruzioni(pagina)}
            {a4 && t.taglia}
            {!dati.online && t.nonOnlineLink}
          </span>
        </div>
        <div className="flex gap-2">
          <Link href={`/pannello/stampa/${id}?tipo=stanze&formato=${a4 ? "a5" : "a4"}${parametri}`} className={stileBottone("secondario")}>
            {a4 ? t.unoPerA5 : t.quattroPerA4}
          </Link>
          <BottoneStampa etichetta={t.stampa} />
        </div>
      </div>

      {dati.stanze.length === 0 ? (
        <p className="p-8 text-center text-testo-tenue">{t.nessunaStanza}</p>
      ) : (
        <div lang={lingua} className="flex flex-col items-center gap-8 bg-superficie-forte py-8 print:block print:bg-white print:p-0">
          {fogli.map((foglio, n) => (
            <div
              key={n}
              className={`bg-superficie shadow-sopra print:shadow-none ${a4 ? "grid grid-cols-2 grid-rows-2" : ""}`}
              style={{
                width: a4 ? "210mm" : "148mm",
                height: a4 ? "297mm" : "210mm",
                breakAfter: n < fogli.length - 1 ? "page" : "auto",
              }}
            >
              {foglio.map((i) => (
                <div key={i} className={a4 ? "flex items-center justify-center overflow-hidden outline-[0.2mm] outline-bordo-campo outline-dashed" : ""}>
                  <Cartello dati={dati} indice={i} scala={scala} tf={tf} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default async function PaginaStampa(props: PageProps<"/pannello/stampa/[id]">) {
  const { t } = await pannelloIn();
  return (
    <Suspense fallback={<p className="p-6 text-testo-spento">{t.comune.caricamento}</p>}>
      <Foglio {...props} />
    </Suspense>
  );
}
