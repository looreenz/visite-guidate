import type { Metadata } from "next";
import { Suspense } from "react";
import { Modulo } from "@/components/pannello/Modulo";
import { SceltaLinguaPannello } from "@/components/pannello/SceltaLinguaPannello";
import { stileCampo, stileEtichetta } from "@/components/stili";
import { pannelloIn } from "@/lib/pannello/lingua";
import { inviaLinkAccesso } from "./azioni";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await pannelloIn();
  return { title: t.accesso.titolo, robots: { index: false } };
}

async function Errore({ searchParams }: { searchParams: PageProps<"/pannello/accesso">["searchParams"] }) {
  const [{ errore }, { t }] = await Promise.all([searchParams, pannelloIn()]);
  const testo = typeof errore === "string" && Object.hasOwn(t.accesso.errori, errore) ? t.accesso.errori[errore] : undefined;
  if (!testo) return null;
  return (
    <p role="alert" className="rounded-controllo bg-errore-fondo px-4 py-3 text-sm text-errore-su-fondo">
      {testo}
    </p>
  );
}

export default async function Accesso({ searchParams }: PageProps<"/pannello/accesso">) {
  const { t } = await pannelloIn();
  return (
    <main className="flex min-h-dvh items-center justify-center bg-sfondo-pannello px-4 py-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold text-testo">
          <span className="flex size-8 items-center justify-center rounded-lg bg-accento text-su-accento" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
            </svg>
          </span>
          Visite guidate
        </p>
        <SceltaLinguaPannello className="w-40" />
        </div>
        <div className="flex flex-col gap-5 scheda p-6 shadow-rilievo sm:p-8">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-testo">{t.accesso.titolo}</h1>
            <p className="text-testo-tenue">{t.accesso.spiega}</p>
          </div>
          <Suspense>
            <Errore searchParams={searchParams} />
          </Suspense>
          <Modulo azione={inviaLinkAccesso} etichetta={t.accesso.invia}>
            <label className={stileEtichetta}>
              {t.accesso.email}
              <input name="email" type="email" required autoComplete="email" placeholder={t.agenti.emailEsempio} className={stileCampo} />
            </label>
          </Modulo>
        </div>
        <p className="text-center text-sm text-testo-tenue">
          {t.accesso.soloInvito}
        </p>
      </div>
    </main>
  );
}
