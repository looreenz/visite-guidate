import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { ModuloProva } from "@/components/landing/ModuloProva";
import { QrCode, ScenaContatti, ScenaDati, ScenaQr } from "@/components/landing/Scene";
import { SceltaLingua } from "@/components/i18n/SceltaLingua";
import { stileBottone } from "@/components/stili";
import { testiLanding } from "@/lib/i18n/landing";
import { linguaO } from "@/lib/i18n/lingue";

const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-grotesk" });

export async function generateMetadata({ params }: PageProps<"/[lingua]">): Promise<Metadata> {
  const t = testiLanding(linguaO((await params).lingua));
  return { title: t.metaTitolo, description: t.metaDescrizione };
}

const SCENE = [ScenaQr, ScenaDati, ScenaContatti];

export default async function Landing({ params }: PageProps<"/[lingua]">) {
  const lingua = linguaO((await params).lingua);
  const t = testiLanding(lingua);
  const DEMO = `/${lingua}/i/casa-demo`;
  return (
    <div className={`${grotesk.variable} tema-agenzie overflow-hidden bg-sfondo text-testo`}>
      <header className="lp-testata mx-auto flex max-w-[1240px] flex-wrap items-center gap-6 px-5 py-6 sm:px-8">
        <span className="font-titolo flex items-center gap-2.5 text-[19px] font-bold">
          <span className="flex size-7 items-center justify-center rounded-lg bg-accento text-su-accento" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
            </svg>
          </span>
          Visite guidate
        </span>
        <nav className="ml-auto flex items-center gap-6 text-[15px]">
          <Link href="/pannello/accesso" className="hidden text-testo-secondario hover:text-testo sm:block">
            {t.accessoAgenzie}
          </Link>
          <SceltaLingua />
          <a href="#prova" className="rounded-dettaglio bg-azione px-[18px] py-[11px] font-semibold text-su-azione hover:bg-azione-hover">
            {t.vogliaProvarlo}
          </a>
        </nav>
      </header>

      <main>
        <section className="lp-testata relative mx-auto grid max-w-[1240px] items-center gap-12 px-5 pt-10 sm:px-8 lg:grid-cols-2 lg:pt-14">
          <div
            className="lp-alone pointer-events-none absolute -top-20 -right-32 size-[640px] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--risalto)_45%,transparent),transparent_65%)]"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-6">
            <span className="lp-entra self-start rounded-full border border-accento/20 bg-accento-tenue px-3 py-1.5 text-[13px] font-semibold text-accento">
              {t.pilota}
            </span>
            <h1
              className="font-titolo lp-entra text-[44px] leading-[0.98] font-bold tracking-[-0.04em] [animation-delay:.1s] sm:text-[64px] lg:text-[76px]"
            >
              {t.titolo1}
              <br />
              <span className="text-accento">{t.titolo2}</span>
            </h1>
            <p className="lp-entra max-w-[500px] text-lg leading-relaxed text-testo-secondario [animation-delay:.2s] sm:text-[19px]">
              {t.sottotitolo}
            </p>
            <div className="lp-entra flex flex-col gap-3.5 [animation-delay:.3s] sm:flex-row">
              <Link
                href={DEMO}
                className={`${stileBottone("primario", "grande")} font-bold!`}
              >
                {t.provaDemo}
              </Link>
              <a
                href="#come-funziona"
                className={`${stileBottone("contorno", "grande")} border-bordo-forte! px-[22px]!`}
              >
                {t.comeFunziona}
              </a>
            </div>
            <p className="text-sm text-testo-tenue">
              {t.notaDemo}
            </p>
          </div>

          <div className="relative flex items-end justify-center gap-7">
            <Link
              href={DEMO}
              aria-label={t.apriDemo}
              className="lp-telefono w-[300px] shrink-0 rounded-[40px] border border-telefono-bordo bg-telefono p-3.5 shadow-[0_40px_100px_color-mix(in_srgb,var(--testo)_25%,transparent)] transition-transform hover:-translate-y-1"
            >
              <div className="flex flex-col overflow-hidden rounded-[28px] bg-telefono-sfondo text-telefono-testo">
                <div className="relative h-[150px]">
                  <Image src="/immobili/casa-demo/soggiorno.jpg" alt="" fill sizes="272px" className="object-cover" preload />
                </div>
                <div className="flex min-h-[290px] flex-col gap-2.5 p-3.5 text-[13.5px] leading-[1.45]">
                  <b className="text-sm">{t.casaDemo} · {t.prezzoDemo}</b>
                  {t.chat.map((m, i) => (
                    <span
                      key={i}
                      style={{ animationDelay: `${0.9 + i * 0.8}s` }}
                      className={
                        m.chi === "compratore"
                          ? "lp-entra max-w-[85%] self-end rounded-[14px_4px_14px_14px] bg-accento px-3 py-2 text-su-accento"
                          : "lp-entra max-w-[90%] rounded-[4px_14px_14px_14px] bg-fumetto px-3 py-2"
                      }
                    >
                      {m.testo}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
            <div
              className="lp-qr relative mb-10 hidden size-[120px] shrink-0 rounded-[18px] border border-bordo bg-superficie p-3 shadow-[0_16px_40px_color-mix(in_srgb,var(--testo)_10%,transparent)] sm:block"
              role="img"
              aria-label={t.qrCartello}
            >
              <QrCode />
              <span className="lp-scan absolute inset-x-1.5 h-0.5 bg-risalto shadow-[0_0_12px_var(--risalto)]" />
            </div>
          </div>
        </section>

        <div className="mt-14 overflow-hidden border-y border-bordo bg-superficie py-[18px]">
          <p className="sr-only">{t.domandeIntro} {t.domande.join(" ")}</p>
          <div className="font-titolo lp-nastro flex w-max gap-10 text-[22px] whitespace-nowrap text-testo-tenue" aria-hidden="true">
            {[...t.domande, ...t.domande].map((d, i) => (
              <span key={i} className="flex items-center gap-10">
                {d}
                <span className="text-accento">•</span>
              </span>
            ))}
          </div>
        </div>

        <section id="come-funziona" className="mx-auto flex max-w-[1240px] scroll-mt-6 flex-col gap-10 px-5 py-20 sm:px-8 lg:py-24">
          <h2 className="font-titolo text-[40px] font-bold tracking-[-0.03em] sm:text-5xl">{t.comeFunziona}</h2>
          <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {t.passi.map((p, i) => {
              const Scena = SCENE[i];
              return (
              <li key={p.titolo} className="flex flex-col gap-3 rounded-finestra border border-bordo bg-superficie p-5 sm:p-6">
                <Scena t={t.scene} />
                <span className="font-titolo mt-2 font-bold text-accento">{p.etichetta}</span>
                <h3 className="text-[22px] font-semibold">{p.titolo}</h3>
                <p className="leading-relaxed text-testo-secondario">{p.testo}</p>
              </li>
              );
            })}
          </ol>
        </section>

        <section id="prova" className="mx-auto max-w-[1240px] scroll-mt-6 px-5 pb-20 sm:px-8 lg:pb-24">
          <div className="grid items-start gap-10 rounded-[28px] bg-accento p-7 text-su-accento sm:p-14 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
            <div className="flex flex-col gap-4">
              <h2 className="font-titolo text-[36px] leading-[1.05] font-bold tracking-[-0.03em] sm:text-[44px]">
                {t.accendiamola}
              </h2>
              <p className="text-lg leading-relaxed text-su-accento-tenue">
                {t.ricontattiamo}
              </p>
              <Link href={DEMO} className="font-semibold text-risalto underline underline-offset-2 hover:text-su-accento">
                {t.primaDemo}
              </Link>
            </div>
            <ModuloProva />
          </div>
        </section>
      </main>

      <footer className="border-t border-bordo">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 text-sm text-testo-tenue sm:px-8">
          <span>{t.piede}</span>
          <Link href="/pannello/accesso" className="hover:text-testo">
            {t.accessoAgenzie}
          </Link>
        </div>
      </footer>
    </div>
  );
}
