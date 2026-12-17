import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoAgenzia } from "@/components/LogoAgenzia";
import { VoceMenu } from "@/components/pannello/VoceMenu";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { esci } from "../accesso/azioni";

export const metadata: Metadata = {
  title: { template: "%s · Pannello", default: "Pannello" },
  robots: { index: false },
};

const icona = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** Numero dei contatti ancora da richiamare, accanto alla voce del menu. */
async function NuoviContatti() {
  const { supabase } = await agenteCorrente();
  const { count } = await supabase
    .from("lead")
    .select("id", { count: "exact", head: true })
    .eq("status", "nuovo");
  if (!count) return null;
  return (
    <span
      className="ml-auto inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#0F5F5C] px-1.5 text-xs font-bold text-white"
      aria-label={`${count} nuovi`}
    >
      {count}
    </span>
  );
}

async function Agenzia() {
  const { agente } = await agenteCorrente();
  // Con il logo basta il logo; senza, un'icona generica accanto al nome.
  return (
    <>
      {!agente.logo && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#0F5F5C] text-white">
          <svg {...icona}>
            <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
          </svg>
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        {agente.logo ? (
          <LogoAgenzia nome={agente.agenzia} logo={agente.logo} className="mb-1 h-9 max-w-full self-start" />
        ) : (
          <span className="truncate font-semibold text-stone-900">{agente.agenzia}</span>
        )}
        <span className="truncate text-xs text-stone-600">{agente.nome}</span>
      </span>
    </>
  );
}

export default function LayoutPannello({ children }: LayoutProps<"/pannello">) {
  return (
    <div className="flex min-h-dvh flex-col bg-stone-100 md:flex-row">
      <nav
        aria-label="Pannello"
        className="flex flex-wrap items-center gap-1 border-b border-stone-200 px-3 py-3 md:sticky md:top-0 md:h-dvh md:w-60 md:flex-col md:flex-nowrap md:items-stretch md:border-r md:border-b-0 md:px-4 md:py-6"
      >
        <div className="flex min-h-11 w-full items-center gap-2.5 px-2 md:mb-4">
          <Suspense fallback={<span className="text-sm text-stone-500">…</span>}>
            <Agenzia />
          </Suspense>
        </div>
        <VoceMenu href="/pannello">
          <svg {...icona}>
            <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
          </svg>
          Immobili
        </VoceMenu>
        <VoceMenu href="/pannello/contatti">
          <svg {...icona}>
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          Contatti
          <Suspense fallback={null}>
            <NuoviContatti />
          </Suspense>
        </VoceMenu>
        <VoceMenu href="/pannello/agenti">
          <svg {...icona}>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
          </svg>
          Agenti
        </VoceMenu>
        <form action={esci} className="md:mt-auto">
          <button
            type="submit"
            className="flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-stone-700 hover:bg-stone-200/60"
          >
            <svg {...icona}>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
            Esci
          </button>
        </form>
      </nav>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-10">
        <div className="mx-auto flex max-w-5xl flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
