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
import { LOCALE } from "@/lib/i18n/lingue";
import { testiPagina } from "@/lib/i18n/pagina";
import { giorniPossibili, ORARI_VISITA, visitaPossibile } from "@/lib/visita";

const campo =
  "h-12 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base outline-none focus:border-[var(--accento)] focus:ring-2 focus:ring-[var(--accento)]/20 aria-[invalid=true]:border-red-500";
const etichetta = "flex flex-col gap-1.5 text-sm font-semibold text-stone-800";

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
        <p className="text-stone-700">
          {esito.visita ? t.grazieVisita(agente, esito.visita) : t.grazie(agente)}
        </p>
        {esito.visita && <p className="text-stone-700">{t.visitaDaConfermare(agente)}</p>}
        <button
          type="button"
          onClick={onChiudi}
          className="flex h-12 items-center justify-center rounded-full bg-[var(--accento)] font-semibold text-white"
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
      <p className="text-sm text-stone-600">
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
            <label className={etichetta}>
              {t.giorno}
              <input
                name="giorno"
                type="date"
                required
                min={giorni.min}
                max={giorni.max}
                defaultValue={v.giorno}
                aria-invalid={!!errori.quando}
                className={`${campo} min-w-0 font-normal`}
              />
            </label>
            <label className={etichetta}>
              {t.ora}
              <select
                // React svuota il modulo dopo l'invio e un select non riprende defaultValue da solo.
                key={v.ora ?? ""}
                name="ora"
                required
                defaultValue={v.ora ?? ""}
                aria-invalid={!!errori.quando}
                className={`${campo} font-normal`}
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

      <label className={etichetta}>
        {t.nome}
        <input
          name="nome"
          defaultValue={v.nome}
          autoComplete="name"
          required
          maxLength={120}
          aria-invalid={!!errori.nome}
          className={campo}
        />
        {errori.nome && <Errore>{errori.nome}</Errore>}
      </label>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-1.5 text-sm font-semibold text-stone-800">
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
          className={campo}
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
          className={campo}
        />
        {(errori.recapito || errori.email) && (
          <Errore>{errori.recapito ?? errori.email}</Errore>
        )}
      </fieldset>

      <label className={etichetta}>
        <span>
          {t.messaggio} <span className="font-normal text-stone-500">{t.facoltativo}</span>
        </span>
        <textarea
          name="messaggio"
          defaultValue={v.messaggio}
          rows={2}
          maxLength={1000}
          className={`${campo} h-auto py-3`}
        />
      </label>

      <details
        open={daGuida || undefined}
        className="rounded-xl bg-stone-50 px-3.5 py-2.5"
      >
        <summary className="cursor-pointer text-sm font-semibold text-stone-800">
          {t.quattroDomande(agente)}
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          {daGuida && (
            <p className="text-sm text-stone-600">
              {t.giaSegnato}
            </p>
          )}
          <label className={etichetta}>
            {t.budgetMassimo}
            <span className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base font-normal text-stone-500">
                {valuta}
              </span>
              <input
                name="budget"
                defaultValue={v.budget}
                inputMode="numeric"
                placeholder="450'000"
                maxLength={20}
                className={`${campo} pl-14`}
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

      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input
          type="checkbox"
          name="consenso"
          defaultChecked={v.consenso === "on"}
          required
          aria-invalid={!!errori.consenso}
          className="mt-0.5 size-5 shrink-0 accent-[var(--accento)]"
        />
        <span>
          {t.consenso(agenzia)}{" "}
          <a href={`/${lingua}/i/${slug}/privacy`} target="_blank" className="font-semibold text-[var(--accento)] underline">
            {t.informativaPrivacy}
          </a>
        </span>
      </label>
      {errori.consenso && <Errore>{errori.consenso}</Errore>}

      {esito.stato === "errore" && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {esito.messaggio}
        </p>
      )}

      <button
        type="submit"
        disabled={inInvio}
        className="flex h-12 items-center justify-center rounded-full bg-[var(--accento)] font-semibold text-white disabled:opacity-60"
      >
        {inInvio ? t.invio : visita ? t.chiediVisitaA(agente) : t.inviaA(agente)}
      </button>
      <p className="text-center text-xs text-stone-600">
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
      <legend className="mb-1.5 text-sm font-semibold text-stone-800">{titolo}</legend>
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
            <span className="flex h-11 items-center rounded-full border border-stone-300 px-4 text-sm peer-checked:border-[var(--accento)] peer-checked:bg-[var(--accento)] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accento)]/40">
              {o.etichetta}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Errore({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-medium text-red-700">{children}</span>;
}
