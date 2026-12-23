"use client";

import { useState, useTransition } from "react";
import { cambiaStatoContatto } from "@/app/pannello/(area)/contatti/azioni";
import { STATI_CONTATTO } from "@/lib/pannello/contatti";
import { useTesti } from "./Lingua";

/** Menu dello stato di un contatto: salva appena si sceglie. */
export function StatoContatto({ id, stato }: { id: string; stato: string }) {
  const t = useTesti();
  const [valore, setValore] = useState(stato);
  const [inCorso, avvia] = useTransition();
  const [errore, setErrore] = useState(false);

  return (
    <label className="flex items-center gap-2 text-sm text-testo-secondario">
      {t.contatti.stato}
      <select
        value={valore}
        disabled={inCorso}
        onChange={(e) => {
          const nuovo = e.target.value;
          const prima = valore;
          setValore(nuovo);
          setErrore(false);
          avvia(async () => {
            if (!(await cambiaStatoContatto(id, nuovo))) {
              setValore(prima);
              setErrore(true);
            }
          });
        }}
        className="h-9 rounded-lg border border-bordo-campo bg-superficie px-2.5 text-sm text-testo disabled:opacity-60"
      >
        {STATI_CONTATTO.map((s) => (
          <option key={s} value={s}>
            {t.contatti.statiContatto[s]}
          </option>
        ))}
      </select>
      {errore && (
        <span role="alert" className="text-errore-testo">
          {t.contatti.nonSalvato}
        </span>
      )}
    </label>
  );
}
