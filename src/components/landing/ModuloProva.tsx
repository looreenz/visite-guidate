"use client";

import { useActionState } from "react";
import { inviaRichiestaProva } from "@/app/[lingua]/azioni";
import type { EsitoProva } from "@/lib/prova";
import { useLingua } from "@/components/i18n/Lingua";
import { testiLanding } from "@/lib/i18n/landing";

const campo =
  "h-12 w-full rounded-xl border-0 bg-white px-3.5 text-base text-[#0B1716] outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-[#7FE3D1] aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-[#FCA5A5]";
const etichetta = "flex flex-col gap-1.5 text-sm font-medium text-[#CFE3E1]";

export function ModuloProva() {
  const lingua = useLingua();
  const t = testiLanding(lingua).modulo;
  const facoltativo = <span className="font-normal text-[#CFE3E1]">{t.facoltativo}</span>;
  const [esito, invia, inInvio] = useActionState<EsitoProva, FormData>(inviaRichiestaProva, {
    stato: "inizio",
  });

  if (esito.stato === "inviato") {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-2xl bg-white/10 p-6 text-white">
        <p className="text-lg font-bold text-[#7FE3D1]">{t.grazie}</p>
        <p>{t.ticontattiamo}</p>
      </div>
    );
  }

  const errori = esito.stato === "errore" ? (esito.campi ?? {}) : {};
  const v = esito.stato === "errore" ? (esito.valori ?? {}) : {};

  return (
    <form action={invia} className="flex flex-col gap-4" noValidate>
      {/* Trappola per i bot: nascosta alle persone e ai lettori di schermo. */}
      <input type="hidden" name="lingua" value={lingua} />
      <input type="text" name="sito" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="grid gap-4 sm:grid-cols-2">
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
        <label className={etichetta}>
          {t.agenzia}
          <input
            name="agenzia"
            defaultValue={v.agenzia}
            autoComplete="organization"
            required
            maxLength={160}
            aria-invalid={!!errori.agenzia}
            className={campo}
          />
          {errori.agenzia && <Errore>{errori.agenzia}</Errore>}
        </label>
        <label className={etichetta}>
          {t.email}
          <input
            name="email"
            type="email"
            defaultValue={v.email}
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={!!errori.email}
            className={campo}
          />
          {errori.email && <Errore>{errori.email}</Errore>}
        </label>
        <label className={etichetta}>
          <span>{t.telefono} {facoltativo}</span>
          <input name="telefono" type="tel" defaultValue={v.telefono} autoComplete="tel" maxLength={40} className={campo} />
        </label>
      </div>
      <label className={etichetta}>
        <span>{t.zona} {facoltativo}</span>
        <input name="localita" defaultValue={v.localita} placeholder={t.zonaEsempio} maxLength={120} className={campo} />
      </label>
      <label className={etichetta}>
        <span>{t.messaggio} {facoltativo}</span>
        <textarea
          name="messaggio"
          defaultValue={v.messaggio}
          rows={3}
          maxLength={1000}
          placeholder={t.messaggioEsempio}
          className={`${campo} h-auto py-3`}
        />
      </label>

      {esito.stato === "errore" && (
        <p role="alert" className="text-sm font-semibold text-[#FECACA]">
          {esito.messaggio}
        </p>
      )}

      <button
        type="submit"
        disabled={inInvio}
        className="flex h-[52px] items-center justify-center rounded-xl bg-[#7FE3D1] px-6 font-bold text-[#0B1716] hover:bg-[#A6EEE1] disabled:opacity-60"
      >
        {inInvio ? t.invio : testiLanding(lingua).vogliaProvarlo}
      </button>
      <p className="text-xs text-[#CFE3E1]">
        {t.nota}
      </p>
    </form>
  );
}

function Errore({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-normal text-[#FECACA]">{children}</span>;
}
