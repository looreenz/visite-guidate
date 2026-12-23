import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoAgenzia } from "@/components/LogoAgenzia";
import { VoceMenu } from "@/components/pannello/VoceMenu";
import { SceltaLinguaPannello } from "@/components/pannello/SceltaLinguaPannello";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { pannelloIn } from "@/lib/pannello/lingua";
import { esci } from "../accesso/azioni";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await pannelloIn();
  return {
    title: { template: `%s · ${t.menu.pannello}`, default: t.menu.pannello },
    robots: { index: false },
  };
}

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
async function NuoviContatti({ piccolo }: { piccolo?: boolean }) {
  const [{ supabase }, { t }] = await Promise.all([agenteCorrente(), pannelloIn()]);
  const { count } = await supabase
    .from("lead")
    .select("id", { count: "exact", head: true })
    .eq("status", "nuovo");
  if (!count) return null;
  return (
    <span
      className={
        piccolo
          ? "absolute top-0 left-1/2 ml-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accento px-1 text-[11px] font-bold text-su-accento"
          : "ml-auto inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-accento px-1.5 text-xs font-bold text-su-accento"
      }
      aria-label={t.menu.nuovi(count)}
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
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accento text-su-accento">
          <svg {...icona}>
            <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
          </svg>
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        {agente.logo ? (
          <LogoAgenzia nome={agente.agenzia} logo={agente.logo} className="mb-1 h-9 max-w-full self-start" />
        ) : (
          <span className="truncate font-semibold text-testo">{agente.agenzia}</span>
        )}
        <span className="truncate text-xs text-testo-tenue">{agente.nome}</span>
      </span>
    </>
  );
}

const VOCI = [
  {
    href: "/pannello",
    voce: "oggi",
    icona: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
  },
  {
    href: "/pannello/immobili",
    voce: "immobili",
    icona: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  },
  {
    href: "/pannello/contatti",
    voce: "contatti",
    icona: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  },
  {
    href: "/pannello/agenti",
    voce: "agenti",
    icona: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      </>
    ),
  },
] as const;

function BottoneEsci({ className, etichetta }: { className: string; etichetta: string }) {
  return (
    <form action={esci}>
      <button type="submit" className={className}>
        <svg {...icona}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
        </svg>
        {etichetta}
      </button>
    </form>
  );
}

export default async function LayoutPannello({ children }: LayoutProps<"/pannello">) {
  const { t } = await pannelloIn();
  return (
    <div className="flex min-h-dvh flex-col bg-sfondo-pannello md:flex-row">
      {/* Telefono: in alto agenzia ed Esci, in basso le voci del menu. */}
      <header className="flex items-center justify-between gap-3 border-b border-bordo bg-superficie px-4 py-3 md:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <Suspense fallback={<span className="text-sm text-testo-spento">…</span>}>
            <Agenzia />
          </Suspense>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <SceltaLinguaPannello breve className="w-[5.5rem]" />
          <BottoneEsci etichetta={t.menu.esci} className="flex h-11 items-center gap-2 rounded-controllo px-3 text-sm font-semibold text-testo-secondario hover:bg-superficie-media" />
        </div>
      </header>
      <nav
        aria-label={t.menu.pannello}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-bordo bg-superficie px-1 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        {VOCI.map((v) => (
          <VoceMenu key={v.href} href={v.href} basso>
            <svg {...icona} width={22} height={22}>
              {v.icona}
            </svg>
            {t.menu[v.voce]}
            {v.href === "/pannello/contatti" && (
              <Suspense fallback={null}>
                <NuoviContatti piccolo />
              </Suspense>
            )}
          </VoceMenu>
        ))}
      </nav>

      {/* Computer: menu a sinistra. */}
      <nav
        aria-label={t.menu.pannello}
        className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r border-bordo bg-superficie px-4 py-6 md:flex"
      >
        <div className="mb-5 flex min-h-11 w-full items-center gap-2.5 px-2">
          <Suspense fallback={<span className="text-sm text-testo-spento">…</span>}>
            <Agenzia />
          </Suspense>
        </div>
        {VOCI.map((v) => (
          <VoceMenu key={v.href} href={v.href}>
            <svg {...icona}>{v.icona}</svg>
            {t.menu[v.voce]}
            {v.href === "/pannello/contatti" && (
              <Suspense fallback={null}>
                <NuoviContatti />
              </Suspense>
            )}
          </VoceMenu>
        ))}
        <div className="mt-auto flex flex-col gap-2 border-t border-bordo pt-3">
          <SceltaLinguaPannello />
          <BottoneEsci etichetta={t.menu.esci} className="flex h-11 w-full items-center gap-2.5 rounded-controllo px-3 text-[15px] font-medium text-testo-secondario hover:bg-superficie-media" />
        </div>
      </nav>
      <main className="min-w-0 flex-1 px-4 pt-6 pb-28 md:px-10 md:py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
