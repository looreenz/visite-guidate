import Link from "next/link";
import { Suspense } from "react";
import { FasciaInteresse, Pallino, TESTO_FASCIA } from "@/components/pannello/Interesse";
import { EtichettaVisita, Visita } from "@/components/pannello/Visita";
import { StatoContatto } from "@/components/pannello/StatoContatto";
import { stileBottone } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import type { TestiPannello } from "@/lib/i18n/pannello";
import { FASCE, nomeFascia, type Fascia } from "@/lib/interesse";
import { etichetteContatto, linkTelefono, prezzoDa, valutaContatti } from "@/lib/pannello/contatti";
import { pannelloIn } from "@/lib/pannello/lingua";
import { testo } from "@/lib/pannello/testi";
import { linguaO, type Lingua } from "@/lib/i18n/lingue";
import { testiPagina } from "@/lib/i18n/pagina";
import { testoVisita, visitaBreve, type StatoVisita } from "@/lib/visita";
import { linkWhatsapp, numeroInternazionale } from "@/lib/whatsapp";

export async function generateMetadata() {
  const { t } = await pannelloIn();
  return { title: t.contatti.titolo };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const formatoData = (locale: string) =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Zurich",
  });

/** Data breve per l'elenco: l'ora se è di oggi, altrimenti il giorno. */
function quandoBreve(iso: string, locale: string): string {
  const formatoGiorno = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "Europe/Zurich" });
  const formatoOra = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });
  const d = new Date(iso);
  return formatoGiorno.format(d) === formatoGiorno.format(new Date()) ? formatoOra.format(d) : formatoGiorno.format(d);
}

const icona = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** «Budget max: EUR 500'000» → { chi: "Budget max", cosa: "EUR 500'000" }, per i riquadri del dettaglio. */
function dividi(etichetta: string): { chi: string; cosa: string } {
  const i = etichetta.indexOf(": ");
  return i > 0 ? { chi: etichetta.slice(0, i), cosa: etichetta.slice(i + 2) } : { chi: "", cosa: etichetta };
}

async function Elenco({ searchParams }: { searchParams: PageProps<"/pannello/contatti">["searchParams"] }) {
  const { immobile, fascia, c: scelto } = await searchParams;
  const filtro = typeof immobile === "string" && UUID.test(immobile) ? immobile : undefined;
  const filtroFascia = FASCE.find((f) => f.valore === fascia)?.valore;
  const idScelto = typeof scelto === "string" && UUID.test(scelto) ? scelto : undefined;
  const [{ supabase, agente }, { lingua, t, locale }] = await Promise.all([agenteCorrente(), pannelloIn()]);

  const [immobili, contatti] = await Promise.all([
    supabase
      .from("property")
      .select("id, title, locality, lead (count), fact_sheet (price_amount, price_currency)")
      .order("updated_at", { ascending: false }),
    (() => {
      const q = supabase
        .from("lead")
        .select(
          "id, property_id, name, phone, email, message, budget, budget_max, mortgage, timing, must_sell, summary, status, created_at, language, visit_at, visit_status, agent (name)",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      return filtro ? q.eq("property_id", filtro) : q;
    })(),
  ]);
  if (immobili.error) throw immobili.error;
  if (contatti.error) throw contatti.error;

  const nomi = new Map(immobili.data.map((p) => [p.id, `${testo(p.title, lingua)} · ${p.locality}`]));
  const conContatti = immobili.data.filter((p) => (p.lead[0]?.count ?? 0) > 0);
  const prezzi = new Map(immobili.data.map((p) => [p.id, prezzoDa(p.fact_sheet)]));

  const valutati = valutaContatti(contatti.data, prezzi, lingua);
  const perFascia = new Map<Fascia, number>(FASCE.map((f) => [f.valore, 0]));
  for (const c of valutati) perFascia.set(c.interesse.fascia, (perFascia.get(c.interesse.fascia) ?? 0) + 1);
  const mostrati = filtroFascia ? valutati.filter((c) => c.interesse.fascia === filtroFascia) : valutati;
  // Il contatto aperto: quello del link, altrimenti il primo dell'elenco (solo su schermo largo).
  const aperto = mostrati.find((c) => c.id === idScelto) ?? mostrati[0];

  const link = (q: { immobile?: string; fascia?: string; c?: string }) => {
    const p = new URLSearchParams();
    if (q.immobile) p.set("immobile", q.immobile);
    if (q.fascia) p.set("fascia", q.fascia);
    if (q.c) p.set("c", q.c);
    const qs = p.toString();
    return `/pannello/contatti${qs ? `?${qs}` : ""}`;
  };

  const filtroLink = (attivo: boolean) =>
    `inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ${
      attivo ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
    }`;

  if (contatti.data.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
        {t.contatti.nessuno}
      </div>
    );
  }

  // Sul telefono si vede una cosa alla volta: l'elenco, oppure il contatto scelto.
  const soloDettaglio = !!idScelto && aperto?.id === idScelto;

  return (
    <>
      <div className={`flex-wrap items-center gap-2 ${soloDettaglio ? "hidden lg:flex" : "flex"}`}>
        <nav aria-label={t.contatti.filtraInteresse} className="flex flex-wrap items-center gap-2">
          <Link href={link({ immobile: filtro })} aria-current={!filtroFascia ? "page" : undefined} className={filtroLink(!filtroFascia)}>
            {t.contatti.tutti(valutati.length)}
          </Link>
          {FASCE.map((f) => (
            <Link
              key={f.valore}
              href={link({ immobile: filtro, fascia: f.valore })}
              aria-current={filtroFascia === f.valore ? "page" : undefined}
              className={filtroLink(filtroFascia === f.valore)}
            >
              <Pallino fascia={f.valore} className="mr-1.5 size-2!" />
              {nomeFascia(f.valore, lingua, true)} ({perFascia.get(f.valore)})
            </Link>
          ))}
        </nav>
        {conContatti.length > 1 && (
          <nav aria-label={t.contatti.filtraImmobile} className="flex flex-wrap gap-2 lg:ml-auto">
            <Link href={link({ fascia: filtroFascia })} aria-current={!filtro ? "page" : undefined} className={filtroLink(!filtro)}>
              {t.contatti.tuttiImmobili}
            </Link>
            {conContatti.map((p) => (
              <Link
                key={p.id}
                href={link({ immobile: p.id, fascia: filtroFascia })}
                aria-current={filtro === p.id ? "page" : undefined}
                className={filtroLink(filtro === p.id)}
              >
                {testo(p.title, lingua)} ({p.lead[0]?.count})
              </Link>
            ))}
          </nav>
        )}
      </div>

      {mostrati.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
          {t.contatti.nessunoInFascia}
        </div>
      ) : (
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <ul
            aria-label={t.contatti.elenco}
            className={`min-w-0 flex-col divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white lg:sticky lg:top-6 lg:flex lg:w-[380px] lg:shrink-0 ${
              soloDettaglio ? "hidden" : "flex"
            }`}
          >
            {mostrati.map((c) => {
              const attivo = c.id === aperto?.id;
              return (
                <li key={c.id}>
                  <Link
                    href={link({ immobile: filtro, fascia: filtroFascia, c: c.id })}
                    aria-current={attivo ? "true" : undefined}
                    className="flex items-center gap-3 px-4 py-3.5 hover:bg-stone-50 lg:aria-[current=true]:bg-[#E6F0EF] lg:aria-[current=true]:shadow-[inset_3px_0_0_#0F5F5C]"
                  >
                    <Pallino fascia={c.interesse.fascia} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-semibold text-stone-900">{c.name}</span>
                      <span className="truncate text-sm text-stone-600">
                        <span className={`font-medium ${TESTO_FASCIA[c.interesse.fascia]}`}>{c.interesse.etichetta}</span>
                        {" · "}
                        {nomi.get(c.property_id) ?? t.comune.immobile}
                      </span>
                      {c.visit_at && c.visit_status && c.visit_status !== "annullata" && (
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium text-stone-800">
                          {t.visita.titolo} {visitaBreve(new Date(c.visit_at), lingua)}
                          <EtichettaVisita stato={c.visit_status as StatoVisita} t={t} />
                        </span>
                      )}
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-sm text-stone-600">{quandoBreve(c.created_at, locale)}</span>
                      {c.status === "nuovo" && (
                        <span className="inline-flex h-5 items-center rounded-full bg-[#0F5F5C] px-2 text-[11px] font-bold text-white">
                          {t.contatti.nuovo}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {aperto && (
            <Dettaglio
              key={aperto.id}
              c={aperto}
              immobile={nomi.get(aperto.property_id) ?? t.comune.immobile}
              etichette={etichetteContatto(aperto, prezzi.get(aperto.property_id)?.valuta ?? "", lingua)}
              conferma={messaggioConferma(aperto, immobili.data.find((p) => p.id === aperto.property_id), agente.nome)}
              t={t}
              lingua={lingua}
              locale={locale}
              indietro={link({ immobile: filtro, fascia: filtroFascia })}
              nascosto={!soloDettaglio}
            />
          )}
        </div>
      )}
    </>
  );
}

/**
 * La conferma della visita da mandare al compratore, nella lingua in cui ha visto la pagina.
 * La manda l'agente: per ora il sito non scrive da solo ai compratori.
 */
function messaggioConferma(
  c: { name: string; language: string; visit_at: string | null },
  immobile: { title: Parameters<typeof testo>[0]; locality: string } | undefined,
  agente: string,
): { oggetto: string; testo: string } | null {
  if (!c.visit_at || !immobile) return null;
  const l = linguaO(c.language);
  const t = testiPagina(l);
  const nome = `${testo(immobile.title, l)}, ${immobile.locality}`;
  return {
    oggetto: t.oggettoConferma(nome),
    testo: t.confermaVisita(c.name, agente, nome, testoVisita(new Date(c.visit_at), l)),
  };
}

type Contatto = ReturnType<typeof valutaContatti<{
  id: string;
  property_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  summary: string | null;
  status: string;
  created_at: string;
  language: string;
  visit_at: string | null;
  visit_status: string | null;
  agent: { name: string } | null;
  budget: string | null;
  budget_max: number | null;
  mortgage: string | null;
  timing: string | null;
  must_sell: boolean | null;
}>>[number];

function Dettaglio({
  c,
  immobile,
  etichette,
  conferma,
  indietro,
  nascosto,
  t,
  lingua,
  locale,
}: {
  t: TestiPannello;
  lingua: Lingua;
  /** Il messaggio di conferma della visita, se il contatto ne ha chiesta una. */
  conferma: { oggetto: string; testo: string } | null;
  locale: string;
  c: Contatto;
  immobile: string;
  etichette: string[];
  indietro: string;
  /** Sul telefono il dettaglio si vede solo quando l'agente apre un contatto. */
  nascosto: boolean;
}) {
  const numero = c.phone && numeroInternazionale(c.phone);
  return (
    <section
      aria-label={t.contatti.contatto(c.name)}
      className={`min-w-0 flex-1 flex-col gap-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 lg:flex ${nascosto ? "hidden" : "flex"}`}
    >
      <Link href={indietro} className="-mt-1 text-sm font-semibold text-[#0F5F5C] lg:hidden">
        {t.contatti.indietro}
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-xl font-bold text-stone-900">
            {c.name}
            {c.status === "nuovo" && (
              <span className="inline-flex h-5 items-center rounded-full bg-[#0F5F5C] px-2 text-[11px] font-bold text-white">{t.contatti.nuovo}</span>
            )}
          </h2>
          <p className="text-sm text-stone-600">
            <Link href={`/pannello/immobili/${c.property_id}`} className="underline-offset-2 hover:underline">
              {immobile}
            </Link>
            {" · "}
            {formatoData(locale).format(new Date(c.created_at))}
            {c.agent?.name && t.contatti.per(c.agent.name)}
          </p>
        </div>
        <StatoContatto key={c.status} id={c.id} stato={c.status} />
      </div>

      {c.visit_at && c.visit_status && conferma && (
        <Visita
          id={c.id}
          quando={new Date(c.visit_at)}
          stato={c.visit_status as StatoVisita}
          whatsapp={numero ? linkWhatsapp(numero, conferma.testo) : null}
          email={
            c.email &&
            `mailto:${c.email}?subject=${encodeURIComponent(conferma.oggetto)}&body=${encodeURIComponent(conferma.testo)}`
          }
          t={t}
          lingua={lingua}
        />
      )}

      <FasciaInteresse interesse={c.interesse} t={t} />

      {etichette.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2">
          {etichette.map((e) => {
            const { chi, cosa } = dividi(e);
            return (
              <div key={e} className="flex flex-col rounded-xl border border-stone-200 px-4 py-3">
                {chi && <dt className="text-sm text-stone-600">{chi}</dt>}
                <dd className="font-semibold text-stone-900 first-letter:uppercase">{cosa}</dd>
              </div>
            );
          })}
        </dl>
      )}

      {c.summary && (
        <div className="flex flex-col gap-1">
          <h3 className="font-bold text-stone-900">{t.contatti.cosaHaChiesto}</h3>
          <p className="whitespace-pre-line text-stone-800">{c.summary}</p>
        </div>
      )}
      {c.message && (
        <div className="flex flex-col gap-1">
          <h3 className="font-bold text-stone-900">{t.contatti.messaggio}</h3>
          <p className="whitespace-pre-line text-stone-800">{c.message}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {c.phone && (
          <a href={linkTelefono(c.phone)} className={stileBottone()}>
            <svg {...icona}>
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
            </svg>
            {c.phone}
          </a>
        )}
        {c.email && (
          <a href={`mailto:${c.email}`} className={stileBottone(c.phone ? "secondario" : "primario")}>
            <svg {...icona}>
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-10 6L2 7" />
            </svg>
            {c.email}
          </a>
        )}
      </div>
    </section>
  );
}

export default async function Contatti({ searchParams }: PageProps<"/pannello/contatti">) {
  const { t } = await pannelloIn();
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-stone-900">{t.contatti.titolo}</h1>
        <p className="text-stone-600">{t.contatti.sottotitolo}</p>
      </div>
      <Suspense fallback={<p className="text-stone-500">{t.comune.caricamento}</p>}>
        <Elenco searchParams={searchParams} />
      </Suspense>
    </>
  );
}
