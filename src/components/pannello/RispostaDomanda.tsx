"use client";

import { useActionState } from "react";
import { ignoraDomanda, rispondiDomanda } from "@/app/pannello/(area)/domande/azioni";
import { stileBottone, stileTesto } from "./stili";

/** Campo della risposta con «Rispondi» e «Ignora» sulla stessa riga. */
export function RispostaDomanda({ id, domanda, risposta }: { id: string; domanda: string; risposta: string | null }) {
  const [esitoRisposta, rispondi, rispondendo] = useActionState(rispondiDomanda, null);
  const [esitoIgnora, ignora, ignorando] = useActionState(ignoraDomanda, null);
  const inCorso = rispondendo || ignorando;
  const esito = ignorando ? null : esitoIgnora ?? esitoRisposta;

  return (
    <form action={rispondi} className="flex flex-col gap-2">
      <input type="hidden" name="domanda" value={id} />
      <textarea
        name="risposta"
        rows={2}
        maxLength={1000}
        defaultValue={risposta ?? ""}
        aria-label={`Risposta a: ${domanda}`}
        placeholder="Es. «Sì, split in soggiorno e camere, del 2022»"
        className={stileTesto}
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={inCorso} className={stileBottone(risposta ? "secondario" : "primario")}>
          {rispondendo ? "Un momento…" : risposta ? "Salva la risposta" : "Rispondi"}
        </button>
        <button type="submit" formAction={ignora} disabled={inCorso} className={stileBottone("secondario")}>
          {risposta ? "Togli la risposta" : "Ignora"}
        </button>
        {esito && !inCorso && (
          <p role={esito.ok ? "status" : "alert"} className={`text-sm ${esito.ok ? "text-emerald-800" : "text-red-700"}`}>
            {esito.messaggio}
          </p>
        )}
      </div>
    </form>
  );
}
