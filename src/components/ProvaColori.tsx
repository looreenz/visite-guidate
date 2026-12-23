"use client";

import { useEffect, useState } from "react";
import "@/app/prova-colori.css";

const PALETTE = [
  { valore: "oggi", nome: "Oggi" },
  { valore: "01", nome: "01 Rosa" },
  { valore: "09", nome: "09 Crema" },
] as const;

/** Prima che la pagina si disegni: legge ?palette= o la scelta già fatta, così i colori non saltano. */
const SCRIPT = `try{var p=new URLSearchParams(location.search).get("palette")||sessionStorage.getItem("palette");if(["oggi","01","09"].includes(p)){document.documentElement.dataset.palette=p;sessionStorage.setItem("palette",p)}}catch(e){}`;

/**
 * PROVA TEMPORANEA, da togliere quando la palette è scelta. Striscia per passare dai colori di
 * oggi alle palette 01 e 09. Compare solo aprendo un link con ?palette=, mai in produzione.
 */
export function ProvaColori() {
  const [scelta, setScelta] = useState<string>();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la scelta sta solo nel browser
    setScelta(document.documentElement.dataset.palette);
  }, []);

  function scegli(valore: string) {
    document.documentElement.setAttribute("data-palette", valore);
    sessionStorage.setItem("palette", valore);
    setScelta(valore);
  }

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div role="group" aria-label="Prova dei colori" className="prova-colori h-11 items-center justify-center gap-1 bg-black text-[13px] text-white">
        {PALETTE.map((p) => (
          <button
            key={p.valore}
            type="button"
            aria-pressed={scelta === p.valore}
            onClick={() => scegli(p.valore)}
            className="h-9 rounded-full px-3.5 font-semibold aria-pressed:bg-white aria-pressed:text-black"
          >
            {p.nome}
          </button>
        ))}
      </div>
    </>
  );
}
