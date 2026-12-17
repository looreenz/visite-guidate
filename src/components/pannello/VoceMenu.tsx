"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

function VoceAttiva({ href, children }: { href: string; children: React.ReactNode }) {
  const percorso = usePathname();
  const attiva = href === "/pannello" ? percorso === href || percorso.startsWith("/pannello/immobili") : percorso.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={attiva ? "page" : undefined}
      className={stileVoce}
    >
      {children}
    </Link>
  );
}

const stileVoce =
  "flex h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-stone-700 hover:bg-stone-200/60 aria-[current=page]:bg-white aria-[current=page]:text-stone-900 aria-[current=page]:shadow-sm";

/** Voce del menu, evidenziata sulla pagina aperta (il percorso si legge nel browser). */
export function VoceMenu({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <Link href={href} className={stileVoce}>
          {children}
        </Link>
      }
    >
      <VoceAttiva href={href}>{children}</VoceAttiva>
    </Suspense>
  );
}
