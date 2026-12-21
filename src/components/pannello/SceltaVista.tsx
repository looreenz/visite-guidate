"use client";

import Link from "next/link";
import { COOKIE_VISTA, type Vista } from "@/lib/pannello/vista";

const VISTE: { valore: Vista; etichetta: string; icona: React.ReactNode }[] = [
  {
    valore: "schede",
    etichetta: "Schede",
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
    etichetta: "Tabella",
    icona: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M3 6h18M3 12h18M3 18h18" />
      </svg>
    ),
  },
];

/** Passa da schede a tabella e ricorda la scelta in un cookie per le visite successive. */
export function SceltaVista({ attiva, stato }: { attiva: Vista; stato?: string }) {
  return (
    <div role="group" aria-label="Come mostrare gli immobili" className="inline-flex rounded-full border border-stone-300 bg-white p-1">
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
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-stone-700 hover:text-stone-900 aria-[current=true]:bg-stone-900 aria-[current=true]:text-white"
          >
            {v.icona}
            {v.etichetta}
          </Link>
        );
      })}
    </div>
  );
}
