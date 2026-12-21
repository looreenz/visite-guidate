"use client";

import { useEffect, useState } from "react";

export type Scheda = { id: string; nome: string; /** Numero da evidenziare accanto al nome (cose da fare). */ badge?: number };

/**
 * Sezioni a schede della pagina di un immobile. La scheda aperta sta nell'indirizzo (#stanze), così
 * i link da altre pagine (es. «#domande» da Oggi) aprono quella giusta. Le altre restano montate
 * ma nascoste: i moduli non perdono quello che si stava scrivendo.
 */
export function Schede({
  schede,
  pannelli,
  etichetta,
}: {
  schede: Scheda[];
  pannelli: Record<string, React.ReactNode>;
  /** Nome del gruppo di schede, per i lettori di schermo. */
  etichetta: string;
}) {
  const [aperta, setAperta] = useState(schede[0]?.id);

  useEffect(() => {
    const leggi = () => {
      const id = window.location.hash.slice(1);
      if (schede.some((s) => s.id === id)) setAperta(id);
    };
    leggi();
    window.addEventListener("hashchange", leggi);
    return () => window.removeEventListener("hashchange", leggi);
  }, [schede]);

  const apri = (id: string) => {
    setAperta(id);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div
        role="tablist"
        aria-label={etichetta}
        className="-mx-4 flex gap-1 overflow-x-auto border-b border-stone-200 px-4 md:mx-0 md:px-0"
        onKeyDown={(e) => {
          // Frecce sinistra/destra tra le schede, come in un normale gruppo di schede.
          const i = schede.findIndex((s) => s.id === aperta);
          const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!dir) return;
          const prossima = schede[(i + dir + schede.length) % schede.length];
          apri(prossima.id);
          document.getElementById(`scheda-${prossima.id}`)?.focus();
        }}
      >
        {schede.map((s) => {
          const attiva = s.id === aperta;
          return (
            <button
              key={s.id}
              id={`scheda-${s.id}`}
              type="button"
              role="tab"
              aria-selected={attiva}
              aria-controls={`pannello-${s.id}`}
              tabIndex={attiva ? 0 : -1}
              onClick={() => apri(s.id)}
              className={`-mb-px flex h-12 shrink-0 items-center gap-2 border-b-[3px] px-3.5 text-[15px] whitespace-nowrap ${
                attiva
                  ? "border-[#0F5F5C] font-bold text-[#0F5F5C]"
                  : "border-transparent font-medium text-stone-600 hover:text-stone-900"
              }`}
            >
              {s.nome}
              {!!s.badge && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 text-xs font-bold text-amber-900">
                  {s.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {schede.map((s) => (
        <div
          key={s.id}
          id={`pannello-${s.id}`}
          role="tabpanel"
          aria-labelledby={`scheda-${s.id}`}
          hidden={s.id !== aperta}
          className="flex flex-col gap-5"
        >
          {pannelli[s.id]}
        </div>
      ))}
    </div>
  );
}
