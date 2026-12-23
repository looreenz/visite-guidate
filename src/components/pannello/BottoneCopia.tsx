"use client";

import { useEffect, useState } from "react";
import { stileBottone } from "@/components/stili";
import { useTesti } from "./Lingua";

/** Copia un testo negli appunti e lo dice sul bottone. */
export function BottoneCopia({ testo, etichetta }: { testo: string; etichetta: string }) {
  const t = useTesti().condividi;
  const [stato, setStato] = useState<"" | "copiato" | "errore">("");
  useEffect(() => {
    if (!stato) return;
    const t = setTimeout(() => setStato(""), 2500);
    return () => clearTimeout(t);
  }, [stato]);
  return (
    <>
      <button
        type="button"
        className={stileBottone("secondario")}
        onClick={() =>
          navigator.clipboard.writeText(testo).then(
            () => setStato("copiato"),
            () => setStato("errore"),
          )
        }
      >
        {stato === "copiato" ? t.copiato : etichetta}
      </button>
      <span role="status" className="sr-only">
        {stato === "copiato" ? t.copiatoAppunti : stato === "errore" ? t.copiaErrore : ""}
      </span>
      {stato === "errore" && <span className="text-sm text-errore-testo">{t.copiaErrore}</span>}
    </>
  );
}
