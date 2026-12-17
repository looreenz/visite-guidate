"use client";

import { useEffect, useId, useState } from "react";
import { stileBottone, stileCampo, stileEtichetta, stileTesto } from "./stili";

type Agente = { id: string; nome: string; slug: string | null };

function rispostaPronta({ titolo, localita, link, agente, agenzia }: Record<string, string>): string {
  return [
    "Buongiorno,",
    "",
    `grazie per l'interesse per «${titolo}» (${localita}).`,
    "",
    "Può fare subito la visita guidata online, quando le è comodo: foto stanza per stanza e una guida che risponde alle sue domande sulla casa, anche la sera e nel fine settimana.",
    link,
    "",
    "Se poi vuole vederla di persona, mi lasci un recapito dalla pagina o risponda a questo messaggio e la ricontatto.",
    "",
    "Cordiali saluti,",
    agente,
    agenzia,
  ].join("\n");
}

function BottoneCopia({ testo, etichetta }: { testo: string; etichetta: string }) {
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
        {stato === "copiato" ? "✓ Copiato" : etichetta}
      </button>
      <span role="status" className="sr-only">
        {stato === "copiato" ? "Copiato negli appunti" : stato === "errore" ? "Copia non riuscita: seleziona il testo e copialo a mano" : ""}
      </span>
      {stato === "errore" && <span className="text-sm text-red-700">Copia non riuscita: seleziona il testo e copialo a mano.</span>}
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
}: {
  id: string;
  base: string;
  slug: string;
  titolo: string;
  localita: string;
  agenzia: string;
  agenti: Agente[];
  agenteImmobile: string;
}) {
  const scegli = useId();
  const [sceltoId, setSceltoId] = useState(agenteImmobile);
  const scelto = agenti.find((a) => a.id === sceltoId);
  const da = scelto && scelto.id !== agenteImmobile ? scelto.slug : null;
  const link = `${base}/i/${slug}${da ? `?da=${encodeURIComponent(da)}` : ""}`;
  const q = da ? `&da=${encodeURIComponent(da)}` : "";

  const predefinita = rispostaPronta({ titolo, localita, link, agente: scelto?.nome ?? "", agenzia });
  const [risposta, setRisposta] = useState(predefinita);
  const [modificata, setModificata] = useState(false);
  // Finché l'agente non la tocca, la risposta segue l'agente scelto.
  const testoRisposta = modificata ? risposta : predefinita;

  const selezionabili = agenti.filter((a) => a.id === agenteImmobile || a.slug);

  return (
    <div className="flex flex-col gap-6">
      {selezionabili.length > 1 && (
        <label className={`${stileEtichetta} sm:max-w-xs`} htmlFor={scegli}>
          Chi presenta l&apos;immobile
          <select id={scegli} value={sceltoId} onChange={(e) => setSceltoId(e.target.value)} className={stileCampo}>
            {selezionabili.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
                {a.id === agenteImmobile ? " (segue l'immobile)" : ""}
              </option>
            ))}
          </select>
          <span className="font-normal text-stone-600">I contatti lasciati dalla pagina arrivano a chi scegli qui.</span>
        </label>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-stone-800">Link pubblico</span>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={link}
            target="_blank"
            className="min-w-0 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 font-mono text-sm break-all text-[#0F5F5C] underline"
          >
            {link}
          </a>
          <BottoneCopia testo={link} etichetta="Copia link" />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-[12rem_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element -- immagine generata dal server, non da ottimizzare */}
        <img
          src={`/pannello/immobili/${id}/qr?formato=svg&scarica=no${q}`}
          alt={`QR code per ${link}`}
          width={192}
          height={192}
          className="size-48 rounded-xl border border-stone-200 bg-white"
        />
        <div className="flex flex-col gap-3">
          <p className="text-sm text-stone-600">
            Per la vetrina, il cartello «vendesi» e il foglio da lasciare in casa durante le visite. Chi lo inquadra apre la pagina con la guida.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={`/pannello/stampa/${id}?formato=a4${q}`} target="_blank" className={stileBottone()}>
              Foglio A4 da stampare
            </a>
            <a href={`/pannello/stampa/${id}?formato=a5${q}`} target="_blank" className={stileBottone("secondario")}>
              Foglio A5
            </a>
          </div>
          <p className="text-sm text-stone-600">
            Cartelli per stanza: da appendere accanto alla porta di ogni stanza approvata. Il QR apre la pagina della stanza con il suo testo.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={`/pannello/stampa/${id}?tipo=stanze&formato=a5${q}`} target="_blank" className={stileBottone("secondario")}>
              Cartelli stanze A5
            </a>
            <a href={`/pannello/stampa/${id}?tipo=stanze&formato=a4${q}`} target="_blank" className={stileBottone("secondario")}>
              4 stanze per A4
            </a>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`/pannello/immobili/${id}/qr?formato=png${q}`} download className={stileBottone("secondario")}>
              Scarica PNG
            </a>
            <a href={`/pannello/immobili/${id}/qr?formato=svg${q}`} download className={stileBottone("secondario")}>
              Scarica SVG
            </a>
          </div>
          <p className="text-xs text-stone-500">Il PNG va bene per stampe fino a 10 cm; per un cartello grande dai al tipografo l&apos;SVG.</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className={stileEtichetta}>
          Risposta pronta per i contatti dai portali
          <textarea
            rows={15}
            value={testoRisposta}
            onChange={(e) => {
              setRisposta(e.target.value);
              setModificata(true);
            }}
            className={`${stileTesto} font-normal`}
          />
          <span className="font-normal text-stone-600">
            Da incollare quando rispondi a chi scrive da Idealista, ImmoScout24, Homegate o Comparis. Puoi cambiarla prima di copiarla.
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <BottoneCopia testo={testoRisposta} etichetta="Copia risposta" />
          {modificata && (
            <button type="button" className={stileBottone("secondario")} onClick={() => setModificata(false)}>
              Ripristina il testo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
