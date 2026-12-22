"use client";

import { useActionState } from "react";
import { inviaRichiestaProva } from "@/app/[lingua]/azioni";
import type { EsitoProva } from "@/lib/prova";
import { useLingua } from "@/components/i18n/Lingua";
import { stileBottone, stileCampoSuAccento, stileEtichettaSuAccento } from "@/components/stili";
import { testiLanding } from "@/lib/i18n/landing";

export function ModuloProva() {
  const lingua = useLingua();
  const t = testiLanding(lingua).modulo;
  const facoltativo = <span className="font-normal text-su-accento-tenue">{t.facoltativo}</span>;
  const [esito, invia, inInvio] = useActionState<EsitoProva, FormData>(inviaRichiestaProva, {
    stato: "inizio",
  });

  if (esito.stato === "inviato") {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-scheda bg-su-accento/10 p-6 text-su-accento">
        <p className="text-lg font-bold text-risalto">{t.grazie}</p>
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
        <label className={stileEtichettaSuAccento}>
          {t.nome}
          <input
            name="nome"
            defaultValue={v.nome}
            autoComplete="name"
            required
            maxLength={120}
            aria-invalid={!!errori.nome}
            className={stileCampoSuAccento}
          />
          {errori.nome && <Errore>{errori.nome}</Errore>}
        </label>
        <label className={stileEtichettaSuAccento}>
          {t.agenzia}
          <input
            name="agenzia"
            defaultValue={v.agenzia}
            autoComplete="organization"
            required
            maxLength={160}
            aria-invalid={!!errori.agenzia}
            className={stileCampoSuAccento}
          />
          {errori.agenzia && <Errore>{errori.agenzia}</Errore>}
        </label>
        <label className={stileEtichettaSuAccento}>
          {t.email}
          <input
            name="email"
            type="email"
            defaultValue={v.email}
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={!!errori.email}
            className={stileCampoSuAccento}
          />
          {errori.email && <Errore>{errori.email}</Errore>}
        </label>
        <label className={stileEtichettaSuAccento}>
          <span>{t.telefono} {facoltativo}</span>
          <input name="telefono" type="tel" defaultValue={v.telefono} autoComplete="tel" maxLength={40} className={stileCampoSuAccento} />
        </label>
      </div>
      <label className={stileEtichettaSuAccento}>
        <span>{t.zona} {facoltativo}</span>
        <input name="localita" defaultValue={v.localita} placeholder={t.zonaEsempio} maxLength={120} className={stileCampoSuAccento} />
      </label>
      <label className={stileEtichettaSuAccento}>
        <span>{t.messaggio} {facoltativo}</span>
        <textarea
          name="messaggio"
          defaultValue={v.messaggio}
          rows={3}
          maxLength={1000}
          placeholder={t.messaggioEsempio}
          className={`${stileCampoSuAccento} h-auto py-3`}
        />
      </label>

      {esito.stato === "errore" && (
        <p role="alert" className="text-sm font-semibold text-errore-su-accento">
          {esito.messaggio}
        </p>
      )}

      <button
        type="submit"
        disabled={inInvio}
        className={`${stileBottone("risalto", "grande")} font-bold!`}
      >
        {inInvio ? t.invio : testiLanding(lingua).vogliaProvarlo}
      </button>
      <p className="text-xs text-su-accento-tenue">
        {t.nota}
      </p>
    </form>
  );
}

function Errore({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-normal text-errore-su-accento">{children}</span>;
}
