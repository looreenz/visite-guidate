import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ModuloProva } from "@/components/landing/ModuloProva";

export const metadata: Metadata = {
  title: "Visite guidate · Una guida AI per ogni immobile",
  description:
    "Per le agenzie immobiliari in Ticino: ogni immobile ha una guida che risponde ai compratori 24 ore su 24, solo con dati verificati, e ti manda i contatti.",
};

const DEMO = "/i/casa-demo";

const PASSI = [
  {
    titolo: "Un QR per ogni immobile",
    testo:
      "Dal pannello stampi il cartello per la vetrina o per la casa, e copi il link da mettere negli annunci. Ogni stanza può avere il suo QR.",
    icona: (
      <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z" />
    ),
  },
  {
    titolo: "Risponde solo con dati verificati",
    testo:
      "La guida usa la scheda dell'immobile che approvi tu. Se non sa una cosa lo dice, e la domanda ti arriva nel pannello per rispondere.",
    icona: (
      <>
        <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </>
    ),
  },
  {
    titolo: "I contatti arrivano nel pannello",
    testo:
      "Chi è interessato lascia nome e recapito, e se vuole budget, mutuo e tempi. L'agente riceve subito un'email e trova tutto nel pannello.",
    icona: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
      </>
    ),
  },
];

export default function Landing() {
  return (
    <div className="bg-white text-stone-900">
      <header className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-4 sm:px-8">
        <Marchio />
        <Link
          href="/pannello/accesso"
          className="ml-auto hidden text-sm font-semibold text-stone-700 hover:text-stone-900 sm:block"
        >
          Accesso agenzie
        </Link>
        <a
          href="#prova"
          className="ml-auto flex h-10 items-center rounded-full border-[1.5px] border-[#0F5F5C] px-4 text-sm font-semibold text-[#0F5F5C] hover:bg-stone-50 sm:ml-4"
        >
          Voglio provarlo
        </a>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-6 pb-16 sm:px-8 lg:grid-cols-[1fr_400px] lg:gap-16 lg:pt-12 lg:pb-24">
          <div className="flex flex-col gap-6">
            <p className="text-sm font-semibold tracking-wide text-[#0F5F5C] uppercase">
              Per le agenzie immobiliari in Ticino
            </p>
            <h1 className="text-[34px] leading-[1.1] font-bold tracking-tight sm:text-5xl">
              Ogni immobile ha una guida che risponde ai compratori 24 ore su 24 e ti manda i contatti.
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-stone-600">
              Il compratore inquadra il QR o apre il link dell&apos;annuncio, guarda le foto e fa le sue
              domande alla guida. Tu ricevi solo chi è davvero interessato, con le informazioni che ti
              servono per richiamarlo.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={DEMO}
                className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#0F5F5C] px-6 font-semibold text-white hover:bg-[#0A403E]"
              >
                Prova la demo dal vivo
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
              <a
                href="#come-funziona"
                className="flex h-12 items-center justify-center rounded-full px-4 font-semibold text-stone-700 hover:bg-stone-100"
              >
                Come funziona
              </a>
            </div>
            <p className="text-sm text-stone-500">
              La demo è una casa di prova dell&apos;agenzia immaginaria Altalume Immobiliare: chiedi alla
              guida quello che chiederebbe un compratore.
            </p>
          </div>

          <Telefono />
        </section>

        <section id="come-funziona" className="scroll-mt-6 bg-stone-50 py-16 lg:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="text-3xl font-bold tracking-tight">Come funziona</h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {PASSI.map((p, i) => (
                <li key={p.titolo} className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-[#E7F0EF] text-[#0F5F5C]">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {p.icona}
                      </svg>
                    </span>
                    <span className="text-sm font-semibold text-stone-500">{i + 1}</span>
                  </div>
                  <h3 className="text-lg font-bold">{p.titolo}</h3>
                  <p className="leading-relaxed text-stone-600">{p.testo}</p>
                </li>
              ))}
            </ol>
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-stone-600">
              {[
                "Nessuna app da scaricare per il compratore",
                "Dati e server in Europa",
                "In italiano, con il nome della tua agenzia",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0F5F5C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="prova" className="scroll-mt-6 py-16 lg:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
            <div className="flex flex-col gap-4">
              <h2 className="text-3xl font-bold tracking-tight">Vuoi provarla su un tuo immobile?</h2>
              <p className="text-lg leading-relaxed text-stone-600">
                Lasciaci i tuoi dati: ti ricontattiamo per preparare insieme la guida su una casa che hai in
                vendita, con le tue foto e la tua scheda.
              </p>
              <Link href={DEMO} className="font-semibold text-[#0F5F5C] underline underline-offset-2">
                Prima vuoi vedere la demo?
              </Link>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
              <ModuloProva />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 text-sm text-stone-500 sm:px-8">
          <span>Visite guidate · progetto pilota in Ticino</span>
          <Link href="/pannello/accesso" className="hover:text-stone-800">
            Accesso agenzie
          </Link>
        </div>
      </footer>
    </div>
  );
}

function Marchio() {
  return (
    <span className="flex items-center gap-2 font-semibold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-[#0F5F5C] text-white" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
        </svg>
      </span>
      Visite guidate
    </span>
  );
}

/** Anteprima di come il compratore vede la guida sul telefono. Solo illustrativa. */
function Telefono() {
  return (
    <Link
      href={DEMO}
      aria-label="Apri la demo dal vivo"
      className="mx-auto block w-full max-w-[340px] rounded-[44px] bg-stone-900 p-3 shadow-2xl shadow-stone-900/20 transition-transform hover:-translate-y-1"
    >
      <div className="flex flex-col overflow-hidden rounded-[34px] bg-white">
        <div className="relative h-[180px]">
          <Image src="/immobili/casa-demo/esterno.jpg" alt="" fill sizes="320px" className="object-cover" preload />
          <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-stone-800">
            Altalume Immobiliare
          </span>
        </div>
        <div className="flex flex-col gap-3 p-4 text-[14px] leading-snug">
          <div>
            <p className="font-bold">Casa di 148 m², Altea</p>
            <p className="font-bold text-[#0F5F5C]">485.000 €</p>
          </div>
          <p className="max-w-[85%] self-end rounded-[16px_4px_16px_16px] bg-[#0F5F5C] px-3.5 py-2.5 text-white">
            Quanto si paga al mese oltre al mutuo?
          </p>
          <p className="max-w-[88%] rounded-[4px_16px_16px_16px] bg-stone-100 px-3.5 py-2.5 text-stone-800">
            Le spese sono di 120 € al mese e comprendono la pulizia delle parti comuni e la manutenzione del
            giardino condominiale. Le utenze sono a parte.
          </p>
          <span className="flex h-10 items-center justify-center rounded-full bg-[#0F5F5C] text-sm font-semibold text-white">
            Lascia i tuoi dati all&apos;agente
          </span>
        </div>
      </div>
    </Link>
  );
}
