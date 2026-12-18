"use client";

import { useActionState } from "react";
import { inviaRichiestaProva } from "@/app/azioni";
import type { EsitoProva } from "@/lib/prova";

const campo =
  "h-12 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base text-stone-900 outline-none focus:border-[#0F5F5C] focus:ring-2 focus:ring-[#0F5F5C]/20 aria-[invalid=true]:border-red-500";
const etichetta = "flex flex-col gap-1.5 text-sm font-semibold text-stone-800";
const facoltativo = <span className="font-normal text-stone-500">(facoltativo)</span>;

export function ModuloProva() {
  const [esito, invia, inInvio] = useActionState<EsitoProva, FormData>(inviaRichiestaProva, {
    stato: "inizio",
  });

  if (esito.stato === "inviato") {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-2xl bg-[#E7F0EF] p-6 text-stone-800">
        <p className="text-lg font-bold text-[#0F5F5C]">Grazie, abbiamo ricevuto la richiesta.</p>
        <p>Ti scriviamo entro un paio di giorni per preparare la guida su uno dei tuoi immobili.</p>
      </div>
    );
  }

  const errori = esito.stato === "errore" ? (esito.campi ?? {}) : {};
  const v = esito.stato === "errore" ? (esito.valori ?? {}) : {};

  return (
    <form action={invia} className="flex flex-col gap-4" noValidate>
      {/* Trappola per i bot: nascosta alle persone e ai lettori di schermo. */}
      <input type="text" name="sito" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={etichetta}>
          Nome e cognome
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
          Agenzia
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
          Email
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
          <span>Telefono {facoltativo}</span>
          <input name="telefono" type="tel" defaultValue={v.telefono} autoComplete="tel" maxLength={40} className={campo} />
        </label>
      </div>
      <label className={etichetta}>
        <span>Zona in cui lavorate {facoltativo}</span>
        <input name="localita" defaultValue={v.localita} placeholder="Ad esempio Lugano e Malcantone" maxLength={120} className={campo} />
      </label>
      <label className={etichetta}>
        <span>Messaggio {facoltativo}</span>
        <textarea
          name="messaggio"
          defaultValue={v.messaggio}
          rows={3}
          maxLength={1000}
          placeholder="Quanti immobili avete in vendita, domande, quando vi farebbe comodo sentirci…"
          className={`${campo} h-auto py-3`}
        />
      </label>

      {esito.stato === "errore" && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {esito.messaggio}
        </p>
      )}

      <button
        type="submit"
        disabled={inInvio}
        className="flex h-12 items-center justify-center rounded-full bg-[#0F5F5C] px-6 font-semibold text-white hover:bg-[#0A403E] disabled:opacity-60 sm:self-start"
      >
        {inInvio ? "Invio…" : "Voglio provarlo"}
      </button>
      <p className="text-xs text-stone-600">
        Usiamo questi dati solo per ricontattarti su questa richiesta. Niente newsletter.
      </p>
    </form>
  );
}

function Errore({ children }: { children: React.ReactNode }) {
  return <span className="text-sm font-normal text-red-700">{children}</span>;
}
