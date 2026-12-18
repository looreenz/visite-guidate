"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

type Props = { href: string; children: React.ReactNode; basso?: boolean };

function VoceAttiva({ href, children, basso }: Props) {
  const percorso = usePathname();
  // «Oggi» è /pannello esatto; le altre voci restano accese anche nelle loro sottopagine.
  const attiva = href === "/pannello" ? percorso === href : percorso.startsWith(href);
  return (
    <Link href={href} aria-current={attiva ? "page" : undefined} className={basso ? stileBasso : stileVoce}>
      {children}
    </Link>
  );
}

const stileVoce =
  "flex h-11 items-center gap-2.5 rounded-xl px-3 text-[15px] font-medium text-stone-700 hover:bg-stone-100 aria-[current=page]:bg-[#E6F0EF] aria-[current=page]:font-semibold aria-[current=page]:text-[#0F5F5C]";

/** Voce della barra in basso sul telefono: icona sopra, nome sotto. */
const stileBasso =
  "relative flex flex-col items-center gap-0.5 py-1.5 text-xs font-medium text-stone-600 aria-[current=page]:font-bold aria-[current=page]:text-[#0F5F5C]";

/** Voce del menu, evidenziata sulla pagina aperta (il percorso si legge nel browser). */
export function VoceMenu(props: Props) {
  return (
    <Suspense
      fallback={
        <Link href={props.href} className={props.basso ? stileBasso : stileVoce}>
          {props.children}
        </Link>
      }
    >
      <VoceAttiva {...props} />
    </Suspense>
  );
}
