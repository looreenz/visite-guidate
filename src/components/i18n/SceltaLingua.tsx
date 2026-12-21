"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { COOKIE_LINGUA, LINGUE, NOMI_LINGUE, type Lingua } from "@/lib/i18n/lingue";
import { useLingua } from "./Lingua";

const ETICHETTA: Record<Lingua, string> = {
  it: "Lingua",
  es: "Idioma",
  en: "Language",
};

/** Ricorda la scelta per un anno: vale anche per gli indirizzi senza lingua (i QR stampati). */
function ricordaLingua(l: Lingua) {
  document.cookie = `${COOKIE_LINGUA}=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/** Il percorso senza la lingua davanti: "/en/i/casa-demo" e "/i/casa-demo" danno "/i/casa-demo". */
function senzaLingua(percorso: string): string {
  const resto = percorso.replace(/^\/(it|es|en)(?=\/|$)/, "");
  return resto || "/";
}

/**
 * Il bottone con la lingua (IT, ES, EN) che apre la scelta. La scelta resta in un cookie,
 * così chi riapre il QR (indirizzo senza lingua) ritrova la sua.
 */
export function SceltaLingua({ className = "", scuro = false }: { className?: string; scuro?: boolean }) {
  const lingua = useLingua();
  const resto = senzaLingua(usePathname());
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);

  // Si chiude toccando fuori o con Esc.
  useEffect(() => {
    function fuori(e: MouseEvent) {
      if (menu.current?.open && !menu.current.contains(e.target as Node)) menu.current.open = false;
    }
    function tasto(e: KeyboardEvent) {
      if (e.key === "Escape" && menu.current) menu.current.open = false;
    }
    document.addEventListener("click", fuori);
    document.addEventListener("keydown", tasto);
    return () => {
      document.removeEventListener("click", fuori);
      document.removeEventListener("keydown", tasto);
    };
  }, []);

  function scegli(e: React.MouseEvent<HTMLAnchorElement>, l: Lingua) {
    e.preventDefault();
    ricordaLingua(l);
    if (menu.current) menu.current.open = false;
    // Si tiene ?da= (l'agente che ha condiviso il link).
    router.push(`/${l}${resto === "/" ? "" : resto}${window.location.search}`);
  }

  return (
    <details ref={menu} className={`relative ${className}`}>
      <summary
        aria-label={`${ETICHETTA[lingua]}: ${NOMI_LINGUE[lingua]}`}
        className={`flex h-11 min-w-14 cursor-pointer list-none items-center justify-center gap-1 rounded-full border px-3 text-sm font-semibold [&::-webkit-details-marker]:hidden ${scuro ? "border-white/40 text-white" : "border-stone-300"}`}
      >
        {lingua.toUpperCase()}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <ul className="absolute right-0 z-20 mt-1.5 flex min-w-40 flex-col rounded-2xl border border-stone-200 bg-white p-1.5 text-stone-900 shadow-lg">
        {LINGUE.map((l) => (
          <li key={l}>
            <a
              href={`/${l}${resto === "/" ? "" : resto}`}
              hrefLang={l}
              lang={l}
              aria-current={l === lingua ? "true" : undefined}
              onClick={(e) => scegli(e, l)}
              className="flex h-11 items-center justify-between gap-3 rounded-xl px-3 text-sm font-medium hover:bg-stone-100 aria-[current=true]:font-bold"
            >
              {NOMI_LINGUE[l]}
              <span className="text-xs text-stone-500">{l.toUpperCase()}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
