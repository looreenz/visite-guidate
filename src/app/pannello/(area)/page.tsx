import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CAMPI_DOMANDA, SchedaDomanda } from "@/components/pannello/Domande";
import { Pallino, TESTO_FASCIA } from "@/components/pannello/Interesse";
import { EtichettaVisita } from "@/components/pannello/Visita";
import { Stato } from "@/components/pannello/Stato";
import { stileBottone } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { linkTelefono, prezzoDa, valutaContatti } from "@/lib/pannello/contatti";
import { indirizziFoto, PASSI_TOTALI, passiImmobile } from "@/lib/pannello/immobili";
import type { TestiPannello } from "@/lib/i18n/pannello";
import { pannelloIn } from "@/lib/pannello/lingua";
import { testo } from "@/lib/pannello/testi";
import { testoVisita, unOraFa, type StatoVisita } from "@/lib/visita";

export async function generateMetadata() {
  const { t } = await pannelloIn();
  return { title: t.oggi.titolo };
}

const FUSO = "Europe/Zurich";

/** «oggi alle 10:45» se è di oggi, «ieri», altrimenti il giorno. */
function quando(iso: string, locale: string, t: TestiPannello): string {
  const formatoGiorno = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: FUSO });
  const formatoOra = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: FUSO });
  const d = new Date(iso);
  const oggi = new Date();
  const ieri = new Date(oggi.getTime() - 86_400_000);
  if (formatoGiorno.format(d) === formatoGiorno.format(oggi)) return t.oggi.oggiAlle(formatoOra.format(d));
  if (formatoGiorno.format(d) === formatoGiorno.format(ieri)) return t.oggi.ieri;
  return formatoGiorno.format(d);
}

function saluto(t: TestiPannello): string {
  const ora = Number(new Intl.DateTimeFormat("it-IT", { hour: "numeric", hourCycle: "h23", timeZone: FUSO }).format(new Date()));
  return ora < 13 ? t.oggi.buongiorno : ora < 18 ? t.oggi.pomeriggio : t.oggi.buonasera;
}

const sezione = "flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white";
const testaSezione = "flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4";

const iconaTelefono = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
  </svg>
);

async function Contenuto() {
  const [{ supabase, agente }, { lingua, t, locale }] = await Promise.all([agenteCorrente(), pannelloIn()]);

  const [immobili, contatti, domande, visite] = await Promise.all([
    supabase
      .from("property")
      .select(
        `id, title, locality, status, updated_at, overview_approved_at,
         fact_sheet (price_amount, price_currency, verified_at),
         room (approved_at), photo (storage_path, is_cover), lead (count)`,
      )
      .order("updated_at", { ascending: false }),
    // Solo i contatti ancora da richiamare: gli altri sono in Contatti.
    supabase
      .from("lead")
      .select("id, property_id, name, phone, email, budget, budget_max, mortgage, timing, must_sell, created_at")
      .eq("status", "nuovo")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("question")
      .select(`${CAMPI_DOMANDA}, property_id`)
      .eq("status", "aperta")
      .order("times_asked", { ascending: false })
      .order("last_asked_at", { ascending: false })
      .limit(50),
    // Le prossime visite, comprese quelle iniziate da poco.
    supabase
      .from("lead")
      .select("id, property_id, name, visit_at, visit_status")
      .in("visit_status", ["da_confermare", "confermata"])
      .gte("visit_at", unOraFa().toISOString())
      .order("visit_at")
      .limit(20),
  ]);
  if (immobili.error) throw immobili.error;
  if (contatti.error) throw contatti.error;
  if (domande.error) throw domande.error;
  if (visite.error) throw visite.error;
  const daConfermare = visite.data.filter((v) => v.visit_status === "da_confermare").length;

  const nomi = new Map(immobili.data.map((p) => [p.id, testo(p.title, lingua)]));
  const prezzi = new Map(immobili.data.map((p) => [p.id, prezzoDa(p.fact_sheet)]));
  const daRichiamare = valutaContatti(contatti.data, prezzi, lingua);
  const caldi = daRichiamare.filter((c) => c.interesse.fascia === "caldo").length;

  // Cosa manca a ogni immobile: gli stessi punti della scheda immobile.
  const conPassi = immobili.data
    .filter((p) => p.status !== "sold")
    .map((p) => ({ p, ...passiImmobile(p, t) }));
  const daCompletare = conPassi.filter((x) => x.p.status !== "online");
  const mostrati = conPassi.slice(0, 4);
  const srcFoto = await indirizziFoto(
    supabase,
    mostrati.map(({ p }) => p.photo.find((f) => f.is_cover)?.storage_path),
  );

  const frase = [
    daConfermare ? t.oggi.visiteFrase(daConfermare) : null,
    daRichiamare.length ? t.oggi.daRichiamareFrase(daRichiamare.length) : null,
    domande.data.length ? t.oggi.domandeFrase(domande.data.length) : null,
  ].filter((x): x is string => !!x);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-sm text-stone-600 first-letter:uppercase">
            {new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: FUSO }).format(new Date())}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            {saluto(t)} {agente.nome}
          </h1>
          <p className="text-stone-600">
            {frase.length ? t.oggi.frase(frase) : t.oggi.niente}
          </p>
        </div>
        <Link href="/pannello/immobili/nuovo" className={stileBottone()}>
          {t.comune.nuovoImmobile}
        </Link>
      </header>

      <section aria-label={t.oggi.riepilogo} className="grid grid-cols-3 gap-2 sm:gap-4">
        <Riquadro titolo={t.oggi.daRichiamare} numero={daRichiamare.length} href="/pannello/contatti">
          {caldi > 0 ? <span className="font-semibold text-red-800">{t.comune.caldi(caldi)}</span> : t.oggi.nessunCaldo}
        </Riquadro>
        <Riquadro titolo={t.oggi.domandeSenzaRisposta} numero={domande.data.length} href="#domande">
          {domande.data.length > 0 ? t.oggi.rispondiQui : t.oggi.tuttoRisposto}
        </Riquadro>
        <Riquadro titolo={t.oggi.daCompletare} numero={daCompletare.length} href="/pannello/immobili">
          {daCompletare[0] ? (
            <span className="font-semibold text-amber-800">
              {testo(daCompletare[0].p.title, lingua)}: {t.comune.passi(daCompletare[0].fatti, PASSI_TOTALI)}
            </span>
          ) : (
            t.oggi.tuttiOnline
          )}
        </Riquadro>
      </section>

      {visite.data.length > 0 && (
        <section aria-labelledby="titolo-visite" className={sezione}>
          <div className={testaSezione}>
            <h2 id="titolo-visite" className="text-lg font-bold text-stone-900">{t.oggi.visite}</h2>
          </div>
          <ul className="divide-y divide-stone-100">
            {visite.data.map((v) => (
              <li key={v.id}>
                <Link href={`/pannello/contatti?c=${v.id}`} className="flex items-center gap-3.5 px-5 py-3.5 hover:bg-stone-50">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold text-stone-900 first-letter:uppercase">
                      {testoVisita(new Date(v.visit_at!), lingua)}
                    </span>
                    <span className="truncate text-sm text-stone-600">
                      {v.name} · {nomi.get(v.property_id) ?? t.comune.immobile}
                    </span>
                  </span>
                  <EtichettaVisita stato={v.visit_status as StatoVisita} t={t} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <section aria-labelledby="titolo-richiamare" className={`${sezione} xl:flex-[3]`}>
          <div className={testaSezione}>
            <h2 id="titolo-richiamare" className="text-lg font-bold text-stone-900">{t.oggi.daRichiamare}</h2>
            <Link href="/pannello/contatti" className="text-sm font-semibold text-[#0F5F5C] underline-offset-2 hover:underline">
              {t.comune.tuttiContatti}
            </Link>
          </div>
          {daRichiamare.length === 0 ? (
            <p className="px-5 py-4 text-stone-600">{t.oggi.nessunNuovo}</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {daRichiamare.slice(0, 6).map((c) => (
                <li key={c.id} className="flex items-center gap-3.5 px-5 py-3.5">
                  <Pallino fascia={c.interesse.fascia} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link href={`/pannello/contatti?c=${c.id}`} className="truncate font-semibold text-stone-900 underline-offset-2 hover:underline">
                      {c.name} <span className={`text-sm font-medium ${TESTO_FASCIA[c.interesse.fascia]}`}>· {c.interesse.etichetta}</span>
                    </Link>
                    <span className="truncate text-sm text-stone-600">
                      {nomi.get(c.property_id) ?? t.comune.immobile} · {c.interesse.perche} · {quando(c.created_at, locale, t)}
                    </span>
                  </div>
                  {c.phone ? (
                    <a
                      href={linkTelefono(c.phone)}
                      aria-label={t.oggi.chiamaChi(c.name)}
                      className={`${stileBottone(c.interesse.fascia === "caldo" ? "primario" : "secondario")} h-10! shrink-0`}
                    >
                      {iconaTelefono}
                      <span className="hidden sm:inline">{t.oggi.chiama}</span>
                    </a>
                  ) : (
                    <Link href={`/pannello/contatti?c=${c.id}`} className={`${stileBottone("secondario")} h-10! shrink-0`}>
                      {t.oggi.apri}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
          {daRichiamare.length > 6 && (
            <p className="border-t border-stone-100 px-5 py-3 text-sm text-stone-600">
              {t.oggi.altri(daRichiamare.length - 6)}{" "}
              <Link href="/pannello/contatti" className="font-semibold text-[#0F5F5C] underline">{t.menu.contatti}</Link>.
            </p>
          )}
        </section>

        <section id="domande" aria-labelledby="titolo-domande" className={`${sezione} scroll-mt-6 xl:flex-[2]`}>
          <div className="flex flex-col gap-1 border-b border-stone-100 px-5 py-4">
            <h2 id="titolo-domande" className="text-lg font-bold text-stone-900">{t.oggi.domandeSenzaRisposta}</h2>
            <p className="text-sm text-stone-600">{t.oggi.spiegaDomande}</p>
          </div>
          {domande.data.length === 0 ? (
            <p className="px-5 py-4 text-stone-600">{t.oggi.nessunaDomanda}</p>
          ) : (
            <div className="flex flex-col gap-3 p-4">
              {domande.data.map((d) => (
                <SchedaDomanda key={d.id} d={{ ...d, immobile: nomi.get(d.property_id) }} />
              ))}
            </div>
          )}
        </section>
      </div>

      <section aria-labelledby="titolo-immobili" className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="titolo-immobili" className="text-lg font-bold text-stone-900">{t.oggi.tuoiImmobili}</h2>
          <Link href="/pannello/immobili" className="text-sm font-semibold text-[#0F5F5C] underline-offset-2 hover:underline">
            {t.oggi.vediTutti}
          </Link>
        </div>
        {mostrati.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
            {t.comune.nessunImmobile}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {mostrati.map(({ p, fatti, prossimo }) => {
              const src = srcFoto(p.photo.find((f) => f.is_cover)?.storage_path);
              const nContatti = p.lead[0]?.count ?? 0;
              return (
                <Link
                  key={p.id}
                  href={`/pannello/immobili/${p.id}`}
                  className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-3 hover:border-stone-300 hover:bg-stone-50"
                >
                  <span className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-stone-200/70">
                    {src ? (
                      <Image src={src} alt="" fill unoptimized sizes="128px" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center px-2 text-center text-xs text-stone-600">{t.oggi.nessunaFoto}</span>
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5 pt-1">
                    <span className="truncate font-bold text-stone-900">{testo(p.title, lingua)}</span>
                    <span className="truncate text-sm text-stone-600">{p.locality}</span>
                    {p.status === "online" ? (
                      <span className="flex flex-wrap items-center gap-2 text-sm text-stone-700">
                        <Stato stato={p.status} t={t} />
                        {t.comune.contatti(nContatti)}
                      </span>
                    ) : (
                      <span className="flex flex-col gap-1">
                        <span className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                          <span className="block h-1.5 w-20 overflow-hidden rounded-full bg-amber-100" aria-hidden="true">
                            <span className="block h-full rounded-full bg-amber-500" style={{ width: `${(fatti / PASSI_TOTALI) * 100}%` }} />
                          </span>
                          {t.oggi.bozzaPassi(fatti, PASSI_TOTALI)}
                        </span>
                        {prossimo && <span className="text-xs text-stone-600 first-letter:uppercase">{t.oggi.prossimo(prossimo)}</span>}
                      </span>
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

function Riquadro({ titolo, numero, href, children }: { titolo: string; numero: number; href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex flex-col gap-0.5 rounded-2xl border border-stone-200 bg-white px-3 py-3 hover:border-stone-300 sm:px-5 sm:py-4">
      <span className="text-xs leading-snug text-stone-600 sm:text-sm">{titolo}</span>
      <span className="text-2xl font-bold text-stone-900 sm:text-3xl">{numero}</span>
      <span className="hidden text-sm text-stone-600 sm:block">{children}</span>
    </Link>
  );
}

export default async function Oggi() {
  const { t } = await pannelloIn();
  return (
    <Suspense fallback={<p className="text-stone-500">{t.comune.caricamento}</p>}>
      <Contenuto />
    </Suspense>
  );
}
