"use client";

import Link from "next/link";
import { COOKIE_VISTA, type Vista } from "@/lib/pannello/vista";
import { useTesti } from "./Lingua";

const VISTE: { valore: Vista; icona: React.ReactNode }[] = [
  {
    valore: "schede",
    icona: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    valore: "tabella",
    icona: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M3 6h18M3 12h18M3 18h18" />
      </svg>
    ),
  },
];

/** Passa da schede a tabella e ricorda la scelta in un cookie per le visite successive. */
export function SceltaVista({ attiva, stato }: { attiva: Vista; stato?: string }) {
  const t = useTesti();
  return (
    <div role="group" aria-label={t.immobili.vista} className="inline-flex rounded-full border border-bordo-campo bg-superficie p-1">
      {VISTE.map((v) => {
        const parametri = new URLSearchParams();
        if (stato) parametri.set("stato", stato);
        parametri.set("vista", v.valore);
        return (
          <Link
            key={v.valore}
            href={`/pannello/immobili?${parametri}`}
            aria-current={v.valore === attiva ? "true" : undefined}
            onClick={() => {
              document.cookie = `${COOKIE_VISTA}=${v.valore}; path=/pannello; max-age=31536000; samesite=lax`;
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-testo-secondario hover:text-testo aria-[current=true]:bg-scuro aria-[current=true]:text-su-scuro"
          >
            {v.icona}
            {t.immobili[v.valore]}
          </Link>
        );
      })}
    </div>
  );
}
