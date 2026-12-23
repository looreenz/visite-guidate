"use client";

import { useActionState } from "react";
import { ignoraDomanda, rispondiDomanda } from "@/app/pannello/(area)/domande/azioni";
import { useTesti } from "./Lingua";
import { stileBottone, stileTesto } from "@/components/stili";

/** Campo della risposta con «Rispondi» e «Ignora» sulla stessa riga. */
export function RispostaDomanda({ id, domanda, risposta }: { id: string; domanda: string; risposta: string | null }) {
  const t = useTesti();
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
        aria-label={t.domande.rispostaA(domanda)}
        placeholder={t.domande.esempio}
        className={stileTesto}
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={inCorso} className={stileBottone(risposta ? "secondario" : "primario")}>
          {rispondendo ? t.comune.unMomento : risposta ? t.domande.salvaRisposta : t.domande.rispondi}
        </button>
        <button type="submit" formAction={ignora} disabled={inCorso} className={stileBottone("secondario")}>
          {risposta ? t.domande.togliRisposta : t.domande.ignora}
        </button>
        {esito && !inCorso && (
          <p role={esito.ok ? "status" : "alert"} className={`text-sm ${esito.ok ? "text-successo-testo" : "text-errore-testo"}`}>
            {esito.messaggio}
          </p>
        )}
      </div>
    </form>
  );
}
