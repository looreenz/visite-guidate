"use client";

import { useActionState } from "react";
import { inviaContatto } from "@/app/i/[slug]/azioni";
import {
  OPZIONI_MUTUO,
  OPZIONI_TEMPI,
  OPZIONI_VENDITA,
  CONSERVAZIONE_MESI,
  testoConsenso,
  type EsitoContatto,
  type Precompilati,
} from "@/lib/contatto";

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
  onChiudi: () => void;
}) {
  const [esito, invia, inInvio] = useActionState<EsitoContatto, FormData>(
    inviaContatto,
    { stato: "inizio" },
  );

  if (esito.stato === "inviato") {
    return (
      <div className="flex flex-col gap-4" role="status">
        <p className="text-stone-700">
          Grazie, {agente} ha ricevuto i tuoi dati e ti ricontatterà presto.
        </p>
        <button
          type="button"
          onClick={onChiudi}
          className="flex h-12 items-center justify-center rounded-full bg-[var(--accento)] font-semibold text-white"
        >
          Torna alla visita
        </button>
      </div>
    );
  }

  const errori = esito.stato === "errore" ? (esito.campi ?? {}) : {};
  const p = precompilati ?? {};
  // Dopo un errore valgono i valori inviati; altrimenti quelli sentiti dalla guida.
  const v: Record<string, string | undefined> =
    esito.stato === "errore"
      ? (esito.valori ?? {})
      : {
          budget: p.budget ? new Intl.NumberFormat("de-CH").format(p.budget) : undefined,
          mutuo: p.mutuo,
          tempi: p.tempi,
          vendita: p.vendita,
        };
  const daGuida = esito.stato !== "errore" && Object.values(p).some((x) => x != null);

  return (
    <form action={invia} className="flex flex-col gap-3.5" noValidate>
      <p className="text-sm text-stone-600">
        {agente} ti ricontatta per rispondere alle tue domande, fissare una
        visita o parlare di un&apos;offerta.
      </p>
      <input type="hidden" name="slug" value={slug} />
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

      <label className={etichetta}>
        Nome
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
          Telefono o email (almeno uno)
        </legend>
        <input
          name="telefono"
          defaultValue={v.telefono}
          type="tel"
          autoComplete="tel"
          placeholder="Telefono"
          aria-label="Telefono"
          maxLength={40}
          aria-invalid={!!errori.recapito}
          className={campo}
        />
        <input
          name="email"
          defaultValue={v.email}
          type="email"
          autoComplete="email"
          placeholder="Email"
          aria-label="Email"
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
          Messaggio <span className="font-normal text-stone-500">(facoltativo)</span>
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
          Quattro domande facoltative per {agente}
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          {daGuida && (
            <p className="text-sm text-stone-600">
              Abbiamo già segnato quello che hai detto in chat: controlla e cambia se serve.
            </p>
          )}
          <label className={etichetta}>
            Budget massimo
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
          <Scelta nome="mutuo" titolo="A che punto è il mutuo?" opzioni={OPZIONI_MUTUO} scelto={v.mutuo} />
          <Scelta nome="tempi" titolo="Quando vorresti comprare?" opzioni={OPZIONI_TEMPI} scelto={v.tempi} />
          <Scelta
            nome="vendita"
            titolo="Devi prima vendere una casa?"
            opzioni={OPZIONI_VENDITA}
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
          {testoConsenso(agenzia)}{" "}
          <a href={`/i/${slug}/privacy`} target="_blank" className="font-semibold text-[var(--accento)] underline">
            Informativa privacy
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
        {inInvio ? "Invio…" : `Invia a ${agente}`}
      </button>
      <p className="text-center text-xs text-stone-600">
        I dati sono conservati al massimo {CONSERVAZIONE_MESI} mesi e usati solo per questo contatto.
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
