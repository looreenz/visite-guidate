"use client";

import { useActionState } from "react";
import { inviaContatto } from "@/app/[lingua]/i/[slug]/azioni";
import { useLingua } from "@/components/i18n/Lingua";
import {
  OPZIONI_MUTUO,
  OPZIONI_TEMPI,
  OPZIONI_VENDITA,
  CONSERVAZIONE_MESI,
  type EsitoContatto,
  type Precompilati,
} from "@/lib/contatto";
import { stileBottone, stileCampoGrande, stileEtichetta } from "@/components/stili";
import { LOCALE } from "@/lib/i18n/lingue";
import { testiPagina } from "@/lib/i18n/pagina";
import { giorniPossibili, ORARI_VISITA, visitaPossibile } from "@/lib/visita";

export function ModuloContatto({
  slug,
  da,
  agente,
  agenzia,
  valuta,
  precompilati,
  visita = false,
  onChiudi,
}: {
  slug: string;
  da?: string;
  agente: string;
  agenzia: string;
  /** Valuta del prezzo dell'immobile: il budget si chiede nella stessa. */
  valuta: string;
  /** Risposte che la guida ha già sentito in chat. */
  precompilati?: Precompilati;
  /** Chiede anche giorno e ora: il contatto diventa una richiesta di visita. */
  visita?: boolean;
  onChiudi: () => void;
}) {
  const lingua = useLingua();
  const t = testiPagina(lingua);
  const [esito, invia, inInvio] = useActionState<EsitoContatto, FormData>(
    inviaContatto,
    { stato: "inizio" },
  );

  if (esito.stato === "inviato") {
    return (
      <div className="flex flex-col gap-4" role="status">
        <p className="text-testo-secondario">
          {esito.visita ? t.grazieVisita(agente, esito.visita) : t.grazie(agente)}
        </p>
        {esito.visita && <p className="text-testo-secondario">{t.visitaDaConfermare(agente)}</p>}
        <button
          type="button"
          onClick={onChiudi}
          className={stileBottone("primario", "invio")}
        >
          {t.tornaAllaVisita}
        </button>
      </div>
    );
  }

  const errori = esito.stato === "errore" ? (esito.campi ?? {}) : {};
  const p = precompilati ?? {};
  // La guida può aver capito male il giorno: si propone solo se si può scegliere davvero.
  const giorni = giorniPossibili();
  const giornoSentito = p.giorno && p.giorno >= giorni.min && p.giorno <= giorni.max ? p.giorno : undefined;
  const oraSentita =
    p.ora && ORARI_VISITA.includes(p.ora) && (!giornoSentito || visitaPossibile(giornoSentito, p.ora))
      ? p.ora
      : undefined;
  // Dopo un errore valgono i valori inviati; altrimenti quelli sentiti dalla guida.
  const v: Record<string, string | undefined> =
    esito.stato === "errore"
      ? (esito.valori ?? {})
      : {
          budget: p.budget ? new Intl.NumberFormat(LOCALE[lingua]).format(p.budget) : undefined,
          mutuo: p.mutuo,
          tempi: p.tempi,
          vendita: p.vendita,
          giorno: giornoSentito,
          ora: oraSentita,
        };
  const daGuida = esito.stato !== "errore" && [p.budget, p.mutuo, p.tempi, p.vendita].some((x) => x != null);

  return (
    <form action={invia} className="flex flex-col gap-3.5" noValidate>
      <p className="text-sm text-testo-tenue">
        {visita ? t.introVisita(agente) : t.introModulo(agente)}
      </p>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="lingua" value={lingua} />
      {da && <input type="hidden" name="da" value={da} />}
      {/* Trappola per i bot: nascosta alle persone e ai lettori di schermo. */}
      <input
        type="text"
        name="sito"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      {visita && (
        <div className="flex flex-col gap-1.5">
          <input type="hidden" name="visita" value="si" />
          <div className="grid grid-cols-2 gap-2.5">
            <label className={stileEtichetta}>
              {t.giorno}
              <input
                name="giorno"
                type="date"
                required
                min={giorni.min}
                max={giorni.max}
                defaultValue={v.giorno}
                aria-invalid={!!errori.quando}
                className={`${stileCampoGrande} min-w-0 font-normal`}
              />
            </label>
            <label className={stileEtichetta}>
              {t.ora}
              <select
                // React svuota il modulo dopo l'invio e un select non riprende defaultValue da solo.
                key={v.ora ?? ""}
                name="ora"
                required
                defaultValue={v.ora ?? ""}
                aria-invalid={!!errori.quando}
                className={`${stileCampoGrande} font-normal`}
              >
                <option value="" disabled>
                  {t.scegliOra}
                </option>
                {ORARI_VISITA.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {errori.quando && <Errore>{errori.quando}</Errore>}
        </div>
      )}

      <label className={stileEtichetta}>
        {t.nome}
        <input
          name="nome"
          defaultValue={v.nome}
          autoComplete="name"
          required
          maxLength={120}
          aria-invalid={!!errori.nome}
          className={stileCampoGrande}
        />
        {errori.nome && <Errore>{errori.nome}</Errore>}
      </label>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-1.5 text-sm font-semibold text-testo-etichetta">
          {t.recapito}
        </legend>
        <input
          name="telefono"
          defaultValue={v.telefono}
          type="tel"
          autoComplete="tel"
          placeholder={t.telefono}
          aria-label={t.telefono}
          maxLength={40}
          aria-invalid={!!errori.recapito}
          className={stileCampoGrande}
        />
        <input
          name="email"
          defaultValue={v.email}
          type="email"
          autoComplete="email"
          placeholder={t.email}
          aria-label={t.email}
          maxLength={254}
          aria-invalid={!!(errori.recapito || errori.email)}
          className={stileCampoGrande}
        />
        {(errori.recapito || errori.email) && (
          <Errore>{errori.recapito ?? errori.email}</Errore>
        )}
      </fieldset>

      <label className={stileEtichetta}>
        <span>
          {t.messaggio} <span className="font-normal text-testo-spento">{t.facoltativo}</span>
        </span>
        <textarea
          name="messaggio"
          defaultValue={v.messaggio}
          rows={2}
          maxLength={1000}
          className={`${stileCampoGrande} h-auto py-3`}
        />
      </label>

      <details
        open={daGuida || undefined}
        className="rounded-controllo bg-superficie-tenue px-3.5 py-2.5"
      >
        <summary className="cursor-pointer text-sm font-semibold text-testo-etichetta">
          {t.quattroDomande(agente)}
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          {daGuida && (
            <p className="text-sm text-testo-tenue">
              {t.giaSegnato}
            </p>
          )}
          <label className={stileEtichetta}>
            {t.budgetMassimo}
            <span className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base font-normal text-testo-spento">
                {valuta}
              </span>
              <input
                name="budget"
                defaultValue={v.budget}
                inputMode="numeric"
                placeholder="450'000"
                maxLength={20}
                className={`${stileCampoGrande} pl-14`}
              />
            </span>
          </label>
          <Scelta
            nome="mutuo"
            titolo={t.domandaMutuo}
            opzioni={OPZIONI_MUTUO.map((o) => ({ valore: o.valore, etichetta: t.mutuo[o.valore] }))}
            scelto={v.mutuo}
          />
          <Scelta
            nome="tempi"
            titolo={t.domandaTempi}
            opzioni={OPZIONI_TEMPI.map((o) => ({ valore: o.valore, etichetta: t.tempi[o.valore] }))}
            scelto={v.tempi}
          />
          <Scelta
            nome="vendita"
            titolo={t.domandaVendita}
            opzioni={OPZIONI_VENDITA.map((o) => ({ valore: o.valore, etichetta: t.vendita[o.valore] }))}
            scelto={v.vendita}
          />
        </div>
      </details>

      <label className="flex items-start gap-3 text-sm text-testo-secondario">
        <input
          type="checkbox"
          name="consenso"
          defaultChecked={v.consenso === "on"}
          required
          aria-invalid={!!errori.consenso}
          className="mt-0.5 size-5 shrink-0 accent-accento"
        />
        <span>
          {t.consenso(agenzia)}{" "}
          <a href={`/${lingua}/i/${slug}/privacy`} target="_blank" className="font-semibold text-accento underline">
            {t.informativaPrivacy}
          </a>
        </span>
      </label>
      {errori.consenso && <Errore>{errori.consenso}</Errore>}

      {esito.stato === "errore" && (
        <p role="alert" className="text-sm font-semibold text-errore-testo">
          {esito.messaggio}
        </p>
      )}

      <button
        type="submit"
        disabled={inInvio}
        className={stileBottone("primario", "invio")}
      >
        {inInvio ? t.invio : visita ? t.chiediVisitaA(agente) : t.inviaA(agente)}
      </button>
      <p className="text-center text-xs text-testo-tenue">
        {t.conservazione(CONSERVAZIONE_MESI)}
      </p>
    </form>
  );
}

function Scelta({
  nome,
  titolo,
  opzioni,
  scelto,
}: {
  nome: string;
  titolo: string;
  opzioni: readonly { valore: string; etichetta: string }[];
  scelto?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-testo-etichetta">{titolo}</legend>
      <div className="flex flex-wrap gap-2">
        {opzioni.map((o) => (
          <label key={o.valore} className="cursor-pointer">
            <input
              type="radio"
              name={nome}
              value={o.valore}
              defaultChecked={scelto === o.valore}
              className="peer sr-only"
            />
            <span className="flex h-11 items-center rounded-full border border-bordo-campo px-4 text-sm peer-checked:border-accento peer-checked:bg-accento peer-checked:text-su-accento peer-focus-visible:ring-2 peer-focus-visible:ring-accento/40">
              {o.etichetta}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Errore({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-medium text-errore-testo">{children}</span>;
}
