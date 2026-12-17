import type { Metadata } from "next";
import { Suspense } from "react";
import { Modulo } from "@/components/pannello/Modulo";
import { stileCampo, stileEtichetta } from "@/components/pannello/stili";
import { inviaLinkAccesso } from "./azioni";

export const metadata: Metadata = {
  title: "Accedi al pannello",
  robots: { index: false },
};

const ERRORI: Record<string, string> = {
  link: "Il link non è valido o è scaduto. Chiedine uno nuovo e aprilo da questo stesso browser.",
  "nessun-agente": "Questa email non è collegata a nessuna agenzia. Chiedi al titolare di aggiungerti.",
};

async function Errore({ searchParams }: { searchParams: PageProps<"/pannello/accesso">["searchParams"] }) {
  const { errore } = await searchParams;
  const testo = typeof errore === "string" ? ERRORI[errore] : undefined;
  if (!testo) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
      {testo}
    </p>
  );
}

export default function Accesso({ searchParams }: PageProps<"/pannello/accesso">) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-stone-100 px-4 py-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        <p className="flex items-center gap-2 font-semibold text-stone-900">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#0F5F5C] text-white" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
            </svg>
          </span>
          Visite guidate
        </p>
        <div className="flex flex-col gap-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-stone-900">Accedi al pannello</h1>
            <p className="text-stone-600">
              Inserisci l&apos;email della tua agenzia: ti mandiamo un link per entrare, senza password.
            </p>
          </div>
          <Suspense>
            <Errore searchParams={searchParams} />
          </Suspense>
          <Modulo azione={inviaLinkAccesso} etichetta="Inviami il link di accesso">
            <label className={stileEtichetta}>
              Email
              <input name="email" type="email" required autoComplete="email" placeholder="nome@agenzia.ch" className={stileCampo} />
            </label>
          </Modulo>
        </div>
        <p className="text-center text-sm text-stone-600">
          Accesso solo su invito: il titolare dell&apos;agenzia aggiunge i colleghi dalla pagina Agenti.
        </p>
      </div>
    </main>
  );
}
