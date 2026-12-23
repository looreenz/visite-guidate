"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { stileBottone, stileCampo, stileEtichetta, stileTesto } from "@/components/stili";
import { LINGUE, LOCALE, NOMI_LINGUE, type Lingua } from "@/lib/i18n/lingue";
import { testiReport } from "@/lib/i18n/report";
import type { DatiReport, Periodo } from "@/lib/pannello/report";
import { BottoneCopia } from "./BottoneCopia";
import { BottoneStampa } from "./BottoneStampa";
import { useTesti } from "./Lingua";

const PERIODI: Periodo[] = [7, 30, 90, 365];

/** «22 dicembre 2026» da un giorno AAAA-MM-GG. */
function giorno(iso: string, lingua: Lingua): string {
  return new Intl.DateTimeFormat(LOCALE[lingua], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T12:00:00Z`),
  );
}

/**
 * Il report per il proprietario: a sinistra i comandi dell'agente, a destra il foglio com'è.
 * In stampa resta solo il foglio. Commento e scelte vivono solo in questa pagina.
 */
export function ReportProprietario({ id, periodo, lingua, dati }: { id: string; periodo: Periodo; lingua: Lingua; dati: DatiReport }) {
  const t = useTesti().report;
  const router = useRouter();
  const [commento, setCommento] = useState("");
  const [altreVisite, setAltreVisite] = useState(0);
  const [nascoste, setNascoste] = useState<string[]>([]);

  const r = testiReport(lingua);
  const visite = dati.visite.fatte + altreVisite;
  const mostrate = dati.senzaRisposta.filter((q) => !nascoste.includes(q.id));
  const massimo = Math.max(1, ...dati.argomenti.map((a) => a.totale));
  const cambia = (nuovo: { giorni?: number; lingua?: string }) =>
    router.replace(`/pannello/report/${id}?giorni=${nuovo.giorni ?? periodo}&lingua=${nuovo.lingua ?? lingua}`, { scroll: false });

  const messaggio = r.messaggio({
    titolo: dati.titolo,
    dal: giorno(dati.dal, lingua),
    al: giorno(dati.al, lingua),
    visitatori: dati.visitatori,
    domande: dati.domande,
    visite,
    agente: dati.agente,
    agenzia: dati.agenzia,
  });
  const sottoVisite = [
    dati.visite.inProgramma > 0 && r.inProgramma(dati.visite.inProgramma),
    dati.visite.daConfermare > 0 && r.daConfermare(dati.visite.daConfermare),
  ].filter(Boolean);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 lg:flex-row lg:items-start lg:p-6 print:block print:max-w-none print:p-0">
      <style>{`@page { size: A4 portrait; margin: 12mm 14mm } @media print { html, body { background: #fff !important } }`}</style>

      <div className="flex flex-col gap-5 lg:w-96 lg:shrink-0 print:hidden">
        <Link href={`/pannello/immobili/${id}#report`} className="text-sm font-semibold text-accento">
          {t.indietro}
        </Link>
        <h1 className="text-2xl font-bold text-testo">{t.titolo}</h1>

        <div className="grid grid-cols-2 gap-3">
          <label className={stileEtichetta}>
            {t.periodo}
            <select value={periodo} onChange={(e) => {
                // Le visite aggiunte a mano valgono per il periodo in cui sono state contate.
                setAltreVisite(0);
                cambia({ giorni: Number(e.target.value) });
              }} className={stileCampo}>
              {PERIODI.map((p) => (
                <option key={p} value={p}>{t.periodi[p]}</option>
              ))}
            </select>
          </label>
          <label className={stileEtichetta}>
            {t.lingua}
            <select value={lingua} onChange={(e) => cambia({ lingua: e.target.value })} className={stileCampo}>
              {LINGUE.map((l) => (
                <option key={l} value={l} lang={l}>{NOMI_LINGUE[l]}</option>
              ))}
            </select>
          </label>
        </div>

        <label className={stileEtichetta}>
          {t.altreVisite}
          <input
            type="number"
            min={0}
            max={99}
            inputMode="numeric"
            value={altreVisite || ""}
            placeholder="0"
            onChange={(e) => setAltreVisite(Math.min(99, Math.max(0, Math.trunc(Number(e.target.value)) || 0)))}
            className={stileCampo}
          />
          <span className="font-normal text-testo-tenue">{t.altreVisiteSpiega}</span>
        </label>

        <label className={stileEtichetta}>
          <span>
            {t.commento} <span className="font-normal text-testo-spento">{t.facoltativo}</span>
          </span>
          <textarea
            rows={4}
            maxLength={600}
            value={commento}
            onChange={(e) => setCommento(e.target.value)}
            placeholder={t.commentoEsempio}
            className={`${stileTesto} font-normal`}
          />
        </label>

        {dati.senzaRisposta.length > 0 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold text-testo-etichetta">{t.domande}</legend>
            <p className="text-sm text-testo-tenue">{t.domandeSpiega}</p>
            {dati.senzaRisposta.map((q) => (
              <label key={q.id} className="flex min-h-11 items-center gap-3 text-sm text-testo">
                <input
                  type="checkbox"
                  checked={!nascoste.includes(q.id)}
                  onChange={(e) => setNascoste((n) => (e.target.checked ? n.filter((x) => x !== q.id) : [...n, q.id]))}
                  className="size-5 shrink-0 accent-accento"
                />
                {q.testo}
              </label>
            ))}
          </fieldset>
        )}

        <div className="flex flex-col items-start gap-2">
          <BottoneStampa etichetta={t.pdf} />
          <p className="text-sm text-testo-tenue">{t.pdfSpiega}</p>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-testo-etichetta">{t.messaggio}</h2>
          <p lang={lingua} className="rounded-controllo border border-bordo bg-superficie p-3 text-sm whitespace-pre-line text-testo-secondario">
            {messaggio}
          </p>
          <div className="flex flex-wrap gap-2">
            <BottoneCopia testo={messaggio} etichetta={t.copia} />
            <a href={`https://wa.me/?text=${encodeURIComponent(messaggio)}`} target="_blank" rel="noopener" className={stileBottone("secondario")}>
              {t.whatsapp}
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent(r.oggetto(dati.titolo))}&body=${encodeURIComponent(messaggio.replace(/\n/g, "\r\n"))}`}
              className={stileBottone("secondario")}
            >
              {t.email}
            </a>
          </div>
        </div>
        <p className="text-xs text-testo-spento">{t.nonSalvato}</p>
      </div>

      <article
        lang={lingua}
        className="flex w-full min-w-0 flex-col gap-8 bg-superficie p-6 text-testo shadow-sopra sm:p-10 lg:max-w-[210mm] lg:flex-1 print:max-w-none print:gap-5 print:p-0 print:text-sm print:shadow-none"
        style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        <header className="flex flex-col gap-5 border-b border-bordo pb-6 print:gap-3 print:pb-4">
          {dati.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={dati.logo} alt={dati.agenzia} className="h-9 self-start" />
          ) : (
            <span className="font-semibold text-accento">{dati.agenzia}</span>
          )}
          <div className="flex flex-col gap-1">
            <h2 className="text-3xl leading-tight font-bold text-balance">{r.titolo}</h2>
            <p className="text-lg text-testo-secondario">
              {dati.titolo}, {dati.localita}
            </p>
            <p className="text-testo-tenue">{r.periodo(giorno(dati.dal, lingua), giorno(dati.al, lingua))}</p>
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4 print:grid-cols-4">
          <Numero nome={r.visitatori} valore={dati.visitatori} />
          <Numero nome={r.domande} valore={dati.domande} />
          <Numero nome={r.contatti} valore={dati.contatti} />
          <Numero nome={r.visite} valore={visite} sotto={sottoVisite.join(", ")} />
        </dl>

        {commento.trim() && (
          <section className="flex break-inside-avoid flex-col gap-2 rounded-controllo bg-accento-tenue p-5 print:p-4">
            <h3 className="font-bold">{r.commento}</h3>
            <p className="whitespace-pre-line text-testo-secondario">{commento.trim()}</p>
          </section>
        )}

        <section className="flex break-inside-avoid flex-col gap-4">
          <h3 className="text-xl font-bold">{r.cosaChiedono}</h3>
          {dati.argomenti.length === 0 ? (
            <p className="text-testo-tenue">{r.nessunaDomanda}</p>
          ) : (
            <ul className="flex flex-col gap-2.5 print:gap-1.5">
              {dati.argomenti.map((a) => (
                <li key={a.argomento} className="grid grid-cols-[1fr_2rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[14rem_1fr_2rem] print:grid-cols-[14rem_1fr_2rem]">
                  <span>{r.argomenti[a.argomento]}</span>
                  <span className="text-right font-semibold tabular-nums sm:order-last print:order-last">{a.totale}</span>
                  <span aria-hidden="true" className="col-span-2 h-2.5 sm:col-span-1 print:col-span-1">
                    <span className="block h-full rounded-r-full bg-accento" style={{ width: `${(a.totale / massimo) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {mostrate.length > 0 && (
          <section className="flex break-inside-avoid flex-col gap-3">
            <h3 className="text-xl font-bold">{r.senzaRisposta}</h3>
            <p className="text-testo-tenue">{r.senzaRispostaSpiega}</p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              {mostrate.map((q) => (
                <li key={q.id}>{q.testo}</li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-auto flex flex-col gap-2 border-t border-bordo pt-5 text-sm text-testo-tenue print:gap-1 print:pt-3 print:text-xs">
          <p>
            {r.comeContiamo}
            {dati.contateDal && ` ${r.contateDal(giorno(dati.contateDal, lingua))}`}
          </p>
          <p>{r.preparatoDa(dati.agente, dati.agenzia, giorno(dati.al, lingua))}</p>
        </footer>
      </article>
    </div>
  );
}

function Numero({ nome, valore, sotto }: { nome: string; valore: number; sotto?: string }) {
  return (
    <div className="flex flex-col-reverse justify-end gap-1">
      <dt className="text-sm leading-snug text-testo-tenue">
        {nome}
        {sotto && <span className="block">({sotto})</span>}
      </dt>
      <dd className="text-4xl font-bold text-accento tabular-nums">{valore}</dd>
    </div>
  );
}
