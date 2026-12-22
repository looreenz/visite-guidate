"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useLingua } from "@/components/i18n/Lingua";
import { COOKIE_LINGUA_PANNELLO, LINGUE, NOMI_LINGUE, isLingua } from "@/lib/i18n/lingue";
import { useTesti } from "./Lingua";

/** Ricorda la scelta per un anno; vale anche per la pagina di accesso. */
function ricorda(l: string) {
  document.cookie = `${COOKIE_LINGUA_PANNELLO}=${l}; path=/pannello; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/** Menu della lingua del pannello: cambia subito tutta la pagina, senza perdere dove si è. */
export function SceltaLinguaPannello({ className = "", breve = false }: { className?: string; breve?: boolean }) {
  const lingua = useLingua();
  const t = useTesti();
  const router = useRouter();
  const [inCorso, avvia] = useTransition();

  return (
    <label className={`relative flex items-center ${className}`}>
      <span className="sr-only">{t.menu.lingua}</span>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="pointer-events-none absolute left-3 text-testo-tenue"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <select
        value={lingua}
        disabled={inCorso}
        onChange={(e) => {
          const l = e.target.value;
          if (!isLingua(l)) return;
          ricorda(l);
          avvia(() => router.refresh());
        }}
        className="h-11 w-full cursor-pointer appearance-none rounded-controllo border border-bordo-campo bg-superficie pr-8 pl-9 text-sm font-medium text-testo-etichetta hover:bg-superficie-tenue disabled:opacity-60"
      >
        {LINGUE.map((l) => (
          <option key={l} value={l} lang={l}>
            {breve ? l.toUpperCase() : NOMI_LINGUE[l]}
          </option>
        ))}
      </select>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="pointer-events-none absolute right-3 text-testo-tenue">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}
