"use client";

import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import type { Esito } from "@/lib/pannello/esito";
import { useTesti } from "./Lingua";
import { stileBottone, type Variante } from "@/components/stili";

/**
 * Modulo del pannello: manda i campi a un'azione del server e mostra l'esito accanto al
 * bottone. I campi non si svuotano dopo l'invio (tranne con `svuota`), così un errore non
 * fa perdere quello che si è scritto. Con `conferma` il primo clic chiede conferma.
 */
export function Modulo({
  azione,
  etichetta,
  variante = "primario",
  conferma,
  svuota = false,
  className = "flex flex-col gap-4",
  children,
}: {
  azione: (prima: Esito, fd: FormData) => Promise<Esito>;
  etichetta: string;
  variante?: Variante;
  conferma?: string;
  svuota?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const t = useTesti();
  const [esito, invia, inCorso] = useActionState(azione, null);
  const [chiedi, setChiedi] = useState(false);
  const modulo = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (svuota && esito?.ok) modulo.current?.reset();
  }, [esito, svuota]);

  return (
    <form
      ref={modulo}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (conferma && !chiedi) {
          setChiedi(true);
          return;
        }
        setChiedi(false);
        const dati = new FormData(e.currentTarget);
        startTransition(() => invia(dati));
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={inCorso} className={stileBottone(variante)}>
          {inCorso ? t.comune.unMomento : chiedi ? conferma : etichetta}
        </button>
        {chiedi && (
          <button type="button" onClick={() => setChiedi(false)} className="text-sm text-testo-tenue underline">
            {t.comune.annulla}
          </button>
        )}
        {esito && !inCorso && (
          <p
            role={esito.ok ? "status" : "alert"}
            className={`text-sm ${esito.ok ? "text-successo-testo" : "text-errore-testo"}`}
          >
            {esito.messaggio}
          </p>
        )}
      </div>
    </form>
  );
}
