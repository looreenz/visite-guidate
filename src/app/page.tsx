import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { ModuloProva } from "@/components/landing/ModuloProva";

const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  title: "Visite guidate · Una guida AI per ogni immobile",
  description:
    "Per le agenzie immobiliari in Ticino: ogni immobile ha una guida che risponde ai compratori 24 ore su 24, solo con dati verificati, e ti manda i contatti.",
};

const DEMO = "/i/casa-demo";
const titolo = "font-[family-name:var(--font-grotesk)]";

/** Domande vere della casa demo, con le risposte prese dalla sua scheda verificata. */
const CHAT = [
  { chi: "compratore", testo: "I mobili restano?" },
  { chi: "guida", testo: "Resta la cucina arredata con gli elettrodomestici. I mobili di soggiorno e camere no." },
  { chi: "compratore", testo: "C'è il posto auto?" },
  { chi: "guida", testo: "Sì, coperto e incluso nel prezzo, nel cortile interno." },
] as const;

const DOMANDE = [
  "Quanto si paga al mese?",
  "C'è l'aria condizionata?",
  "Che classe energetica ha?",
  "Quando è disponibile?",
  "C'è la fibra?",
  "I mobili restano?",
];

const PASSI = [
  {
    etichetta: "01 — QR",
    titolo: "Un QR per ogni immobile",
    testo: "Cartello per la vetrina o per la casa, link per gli annunci, un QR per ogni stanza. Tutto dal pannello.",
  },
  {
    etichetta: "02 — Dati verificati",
    titolo: "Non inventa niente",
    testo: "Risponde solo con la scheda che approvi tu. Se non sa una cosa lo dice, e la domanda arriva a te.",
  },
  {
    etichetta: "03 — Contatti",
    titolo: "Arrivano nel pannello",
    testo: "Nome e recapito e, se il compratore li indica, budget, mutuo e tempi. L'agente riceve subito un'email.",
  },
];

export default function Landing() {
  return (
    <div className={`${grotesk.variable} overflow-hidden bg-[#F5F7F5] text-[#0B1716]`}>
      <header className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-6 px-5 py-6 sm:px-8">
        <span className={`${titolo} flex items-center gap-2.5 text-[19px] font-bold`}>
          <span className="flex size-7 items-center justify-center rounded-lg bg-[#0F5F5C] text-white" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
            </svg>
          </span>
          Visite guidate
        </span>
        <nav className="ml-auto flex items-center gap-6 text-[15px]">
          <Link href="/pannello/accesso" className="hidden text-[#4B5E5A] hover:text-[#0B1716] sm:block">
            Accesso agenzie
          </Link>
          <a href="#prova" className="rounded-[10px] bg-[#0F5F5C] px-[18px] py-[11px] font-semibold text-white hover:bg-[#0A403E]">
            Voglio provarlo
          </a>
        </nav>
      </header>

      <main>
        <section className="relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pt-10 sm:px-8 lg:grid-cols-2 lg:pt-14">
          <div
            className="lp-alone pointer-events-none absolute -top-20 -right-32 size-[640px] rounded-full bg-[radial-gradient(circle,rgba(127,227,209,.45),transparent_65%)]"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-6">
            <span className="lp-entra self-start rounded-full border border-[#0F5F5C]/20 bg-[#E3F4F0] px-3 py-1.5 text-[13px] font-semibold text-[#0F5F5C]">
              Pilota in Ticino · agenzie immobiliari
            </span>
            <h1
              className={`${titolo} lp-entra text-[44px] leading-[0.98] font-bold tracking-[-0.04em] [animation-delay:.1s] sm:text-[64px] lg:text-[76px]`}
            >
              La casa risponde.
              <br />
              <span className="text-[#0F5F5C]">Tu ricevi i contatti.</span>
            </h1>
            <p className="lp-entra max-w-[500px] text-lg leading-relaxed text-[#4B5E5A] [animation-delay:.2s] sm:text-[19px]">
              Ogni immobile ha una guida AI che risponde ai compratori 24 ore su 24, solo con i dati che hai
              verificato, e ti passa chi è davvero interessato.
            </p>
            <div className="lp-entra flex flex-col gap-3.5 [animation-delay:.3s] sm:flex-row">
              <Link
                href={DEMO}
                className="flex h-[52px] items-center justify-center rounded-xl bg-[#0F5F5C] px-[26px] font-bold text-white hover:bg-[#0A403E]"
              >
                Prova la demo dal vivo
              </Link>
              <a
                href="#come-funziona"
                className="flex h-[52px] items-center justify-center rounded-xl border border-[#C9D6D3] bg-white px-[22px] font-semibold hover:bg-stone-50"
              >
                Come funziona
              </a>
            </div>
            <p className="text-sm text-[#5B6E6A]">
              La demo è una casa di prova dell&apos;agenzia immaginaria Altalume Immobiliare.
            </p>
          </div>

          <div className="relative flex items-end justify-center gap-7">
            <Link
              href={DEMO}
              aria-label="Apri la demo dal vivo"
              className="w-[300px] shrink-0 rounded-[40px] border border-[#23403C] bg-[#132523] p-3.5 shadow-[0_40px_100px_rgba(11,23,22,.25)] transition-transform hover:-translate-y-1"
            >
              <div className="flex flex-col overflow-hidden rounded-[28px] bg-[#F7F6F3] text-[#1C1917]">
                <div className="relative h-[150px]">
                  <Image src="/immobili/casa-demo/soggiorno.jpg" alt="" fill sizes="272px" className="object-cover" preload />
                </div>
                <div className="flex min-h-[290px] flex-col gap-2.5 p-3.5 text-[13.5px] leading-[1.45]">
                  <b className="text-sm">Casa di 148 m², Altea · 485.000 €</b>
                  {CHAT.map((m, i) => (
                    <span
                      key={i}
                      style={{ animationDelay: `${0.9 + i * 0.8}s` }}
                      className={
                        m.chi === "compratore"
                          ? "lp-entra max-w-[85%] self-end rounded-[14px_4px_14px_14px] bg-[#0F5F5C] px-3 py-2 text-white"
                          : "lp-entra max-w-[90%] rounded-[4px_14px_14px_14px] bg-[#ECEAE6] px-3 py-2"
                      }
                    >
                      {m.testo}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
            <div
              className="relative mb-10 hidden size-[120px] shrink-0 rounded-[18px] border border-[#DCE5E2] bg-white p-3 shadow-[0_16px_40px_rgba(11,23,22,.1)] sm:block"
              role="img"
              aria-label="Codice QR del cartello"
            >
              <svg viewBox="0 0 21 21" width="96" height="96" aria-hidden="true">
                <path
                  fill="#0B1716"
                  d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM14 0h7v7h-7zM15 1v5h5V1zM16 2h3v3h-3zM0 14h7v7H0zM1 15v5h5v-5zM2 16h3v3H2zM9 0h2v2H9zM9 4h3v2H9zM8 8h3v3H8zM13 9h2v2h-2zM17 8h4v2h-4zM9 13h2v3H9zM12 12h3v2h-3zM16 13h2v2h-2zM13 16h2v5h-2zM17 17h4v2h-4zM19 13h2v2h-2zM8 18h3v3H8zM0 9h3v2H0zM4 8h2v4H4z"
                />
              </svg>
              <span className="lp-scan absolute inset-x-1.5 h-0.5 bg-[#7FE3D1] shadow-[0_0_12px_#7FE3D1]" />
            </div>
          </div>
        </section>

        <div className="mt-14 overflow-hidden border-y border-[#DCE5E2] bg-white py-[18px]">
          <p className="sr-only">Domande che fanno i compratori: {DOMANDE.join(" ")}</p>
          <div className={`${titolo} lp-nastro flex w-max gap-10 text-[22px] whitespace-nowrap text-[#5B6E6A]`} aria-hidden="true">
            {[...DOMANDE, ...DOMANDE].map((d, i) => (
              <span key={i} className="flex items-center gap-10">
                {d}
                <span className="text-[#0F5F5C]">•</span>
              </span>
            ))}
          </div>
        </div>

        <section id="come-funziona" className="mx-auto flex max-w-[1240px] scroll-mt-6 flex-col gap-10 px-5 py-20 sm:px-8 lg:py-24">
          <h2 className={`${titolo} text-[40px] font-bold tracking-[-0.03em] sm:text-5xl`}>Come funziona</h2>
          <ol className="grid gap-5 md:grid-cols-3">
            {PASSI.map((p) => (
              <li key={p.titolo} className="flex flex-col gap-3 rounded-[20px] border border-[#DCE5E2] bg-white p-7">
                <span className={`${titolo} font-bold text-[#0F5F5C]`}>{p.etichetta}</span>
                <h3 className="text-[22px] font-semibold">{p.titolo}</h3>
                <p className="leading-relaxed text-[#4B5E5A]">{p.testo}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="prova" className="mx-auto max-w-[1240px] scroll-mt-6 px-5 pb-20 sm:px-8 lg:pb-24">
          <div className="grid items-start gap-10 rounded-[28px] bg-[#0F5F5C] p-7 text-white sm:p-14 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
            <div className="flex flex-col gap-4">
              <h2 className={`${titolo} text-[36px] leading-[1.05] font-bold tracking-[-0.03em] sm:text-[44px]`}>
                Accendiamola su una tua casa.
              </h2>
              <p className="text-lg leading-relaxed text-[#CFE3E1]">
                Ti ricontattiamo per preparare la guida su un immobile che hai in vendita, con le tue foto e la tua
                scheda.
              </p>
              <Link href={DEMO} className="font-semibold text-[#7FE3D1] underline underline-offset-2 hover:text-white">
                Prima vuoi vedere la demo?
              </Link>
            </div>
            <ModuloProva />
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DCE5E2]">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 text-sm text-[#5B6E6A] sm:px-8">
          <span>Visite guidate · progetto pilota in Ticino</span>
          <Link href="/pannello/accesso" className="hover:text-[#0B1716]">
            Accesso agenzie
          </Link>
        </div>
      </footer>
    </div>
  );
}
