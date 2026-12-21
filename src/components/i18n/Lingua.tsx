"use client";

import { createContext, useContext } from "react";
import { LINGUA_BASE, type Lingua } from "@/lib/i18n/lingue";

const ContestoLingua = createContext<Lingua>(LINGUA_BASE);

/** La lingua della pagina, per i componenti client. */
export function ConLingua({ lingua, children }: { lingua: Lingua; children: React.ReactNode }) {
  return <ContestoLingua value={lingua}>{children}</ContestoLingua>;
}

export function useLingua(): Lingua {
  return useContext(ContestoLingua);
}
