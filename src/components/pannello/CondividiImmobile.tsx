"use client";

import { useEffect, useId, useState } from "react";
import { testiFogli } from "@/lib/i18n/fogli";
import { isLingua, LINGUE, NOMI_LINGUE, type Lingua } from "@/lib/i18n/lingue";
import { useTesti } from "./Lingua";
import { stileBottone, stileCampo, stileEtichetta, stileTesto } from "@/components/stili";

type Agente = { id: string; nome: string; slug: string | null };

function BottoneCopia({ testo, etichetta }: { testo: string; etichetta: string }) {
  const t = useTesti().condividi;
  const [stato, setStato] = useState<"" | "copiato" | "errore">("");
  useEffect(() => {
    if (!stato) return;
    const t = setTimeout(() => setStato(""), 2500);
    return () => clearTimeout(t);
  }, [stato]);
  return (
    <>
      <button
        type="button"
        className={stileBottone("secondario")}
        onClick={() =>
          navigator.clipboard.writeText(testo).then(
            () => setStato("copiato"),
            () => setStato("errore"),
          )
        }
      >
        {stato === "copiato" ? t.copiato : etichetta}
      </button>
      <span role="status" className="sr-only">
        {stato === "copiato" ? t.copiatoAppunti : stato === "errore" ? t.copiaErrore : ""}
      </span>
      {stato === "errore" && <span className="text-sm text-errore-testo">{t.copiaErrore}</span>}
    </>
  );
}

/**
 * Link pubblico, QR code e testo per rispondere ai contatti dei portali. L'agente sceglie chi
 * presenta: per l'agente dell'immobile il link resta corto, per gli altri aggiunge ?da=.
 */
export function CondividiImmobile({
  id,
  base,
  slug,
  titolo,
  localita,
  agenzia,
  agenti,
  agenteImmobile,
  lingua,
  titoli,
}: {
  /** Lingua del pannello: quella proposta per fogli e risposta. */
  lingua: Lingua;
  /** Il titolo dell'immobile in ogni lingua (l'italiano se manca la traduzione). */
  titoli: Record<Lingua, string>;
  id: string;
  base: string;
  slug: string;
  titolo: string;
  localita: string;
  agenzia: string;
  agenti: Agente[];
  agenteImmobile: string;
}) {
  const t = useTesti().condividi;
  const scegli = useId();
  const scegliLingua = useId();
  const [perCompratori, setPerCompratori] = useState<Lingua>(lingua);
  const [sceltoId, setSceltoId] = useState(agenteImmobile);
  const scelto = agenti.find((a) => a.id === sceltoId);
  const da = scelto && scelto.id !== agenteImmobile ? scelto.slug : null;
  const link = `${base}/i/${slug}${da ? `?da=${encodeURIComponent(da)}` : ""}`;
  const q = da ? `&da=${encodeURIComponent(da)}` : "";
  const ql = `${q}&lingua=${perCompratori}`;

  const predefinita = testiFogli(perCompratori).risposta({
    titolo: titoli[perCompratori] || titolo,
    localita,
    link,
    agente: scelto?.nome ?? "",
    agenzia,
  });
  const [risposta, setRisposta] = useState(predefinita);
  const [modificata, setModificata] = useState(false);
  // Finché l'agente non la tocca, la risposta segue l'agente scelto.
  const testoRisposta = modificata ? risposta : predefinita;

  const selezionabili = agenti.filter((a) => a.id === agenteImmobile || a.slug);

  return (
    <div className="flex flex-col gap-6">
      {selezionabili.length > 1 && (
        <label className={`${stileEtichetta} sm:max-w-xs`} htmlFor={scegli}>
          {t.chiPresenta}
          <select id={scegli} value={sceltoId} onChange={(e) => setSceltoId(e.target.value)} className={stileCampo}>
            {selezionabili.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
                {a.id === agenteImmobile ? t.segue : ""}
              </option>
            ))}
          </select>
          <span className="font-normal text-testo-tenue">{t.chiPresentaSpiega}</span>
        </label>
      )}

      <label className={`${stileEtichetta} sm:max-w-xs`} htmlFor={scegliLingua}>
        {t.linguaCompratori}
        <select
          id={scegliLingua}
          value={perCompratori}
          onChange={(e) => {
            if (isLingua(e.target.value)) setPerCompratori(e.target.value);
          }}
          className={stileCampo}
        >
          {LINGUE.map((l) => (
            <option key={l} value={l} lang={l}>
              {NOMI_LINGUE[l]}
            </option>
          ))}
        </select>
        <span className="font-normal text-testo-tenue">{t.linguaCompratoriSpiega}</span>
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-testo-etichetta">{t.linkPubblico}</span>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={link}
            target="_blank"
            className="min-w-0 rounded-controllo border border-bordo bg-superficie-tenue px-3 py-2.5 font-mono text-sm break-all text-accento underline"
          >
            {link}
          </a>
          <BottoneCopia testo={link} etichetta={t.copiaLink} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-[12rem_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element -- immagine generata dal server, non da ottimizzare */}
        <img
          src={`/pannello/immobili/${id}/qr?formato=svg&scarica=no${q}`}
          alt={t.qrPer(link)}
          width={192}
          height={192}
          className="size-48 rounded-controllo border border-bordo bg-superficie"
        />
        <div className="flex flex-col gap-3">
          <p className="text-sm text-testo-tenue">
            {t.perVetrina}
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={`/pannello/stampa/${id}?formato=a4${ql}`} target="_blank" className={stileBottone()}>
              {t.foglioA4}
            </a>
            <a href={`/pannello/stampa/${id}?formato=a5${ql}`} target="_blank" className={stileBottone("secondario")}>
              {t.foglioA5}
            </a>
          </div>
          <p className="text-sm text-testo-tenue">
            {t.cartelliSpiega}
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={`/pannello/stampa/${id}?tipo=stanze&formato=a5${ql}`} target="_blank" className={stileBottone("secondario")}>
              {t.cartelliA5}
            </a>
            <a href={`/pannello/stampa/${id}?tipo=stanze&formato=a4${ql}`} target="_blank" className={stileBottone("secondario")}>
              {t.cartelliA4}
            </a>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`/pannello/immobili/${id}/qr?formato=png${q}`} download className={stileBottone("secondario")}>
              {t.scaricaPng}
            </a>
            <a href={`/pannello/immobili/${id}/qr?formato=svg${q}`} download className={stileBottone("secondario")}>
              {t.scaricaSvg}
            </a>
          </div>
          <p className="text-xs text-testo-spento">{t.pngSvg}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className={stileEtichetta}>
          {t.rispostaPronta}
          <textarea
            rows={15}
            value={testoRisposta}
            onChange={(e) => {
              setRisposta(e.target.value);
              setModificata(true);
            }}
            className={`${stileTesto} font-normal`}
          />
          <span className="font-normal text-testo-tenue">
            {t.rispostaSpiega}
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <BottoneCopia testo={testoRisposta} etichetta={t.copiaRisposta} />
          {modificata && (
            <button type="button" className={stileBottone("secondario")} onClick={() => setModificata(false)}>
              {t.ripristina}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
