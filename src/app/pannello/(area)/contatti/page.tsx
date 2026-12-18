import Link from "next/link";
import { Suspense } from "react";
import { CAMPI_DOMANDA, SchedaDomanda } from "@/components/pannello/Domande";
import { StatoContatto } from "@/components/pannello/StatoContatto";
import { stileBottone } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { leggiBudget } from "@/lib/contatto";
import { calcolaInteresse, FASCE, ordineFascia, type Fascia, type Interesse } from "@/lib/interesse";
import { etichetteContatto } from "@/lib/pannello/contatti";
import { testo } from "@/lib/pannello/testi";

export const metadata = { title: "Contatti" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function quando(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Zurich",
  }).format(new Date(iso));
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

async function Elenco({ searchParams }: { searchParams: PageProps<"/pannello/contatti">["searchParams"] }) {
  const { immobile, fascia } = await searchParams;
  const filtro = typeof immobile === "string" && UUID.test(immobile) ? immobile : undefined;
  const filtroFascia = FASCE.find((f) => f.valore === fascia)?.valore;
  const { supabase } = await agenteCorrente();

  const [immobili, contatti, domande] = await Promise.all([
    supabase
      .from("property")
      .select("id, title, locality, lead (count), fact_sheet (price_amount, price_currency)").order("updated_at", { ascending: false }),
    (() => {
      const q = supabase
        .from("lead")
        .select(
          "id, property_id, name, phone, email, message, budget, budget_max, mortgage, timing, must_sell, summary, status, created_at, agent (name)",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      return filtro ? q.eq("property_id", filtro) : q;
    })(),
    (() => {
      const q = supabase
        .from("question")
        .select(`${CAMPI_DOMANDA}, property_id`)
        .eq("status", "aperta")
        .order("times_asked", { ascending: false })
        .order("last_asked_at", { ascending: false })
        .limit(50);
      return filtro ? q.eq("property_id", filtro) : q;
    })(),
  ]);
  if (immobili.error) throw immobili.error;
  if (contatti.error) throw contatti.error;
  if (domande.error) throw domande.error;

  const nomi = new Map(immobili.data.map((p) => [p.id, `${testo(p.title)} · ${p.locality}`]));
  const conContatti = immobili.data.filter((p) => (p.lead[0]?.count ?? 0) > 0);
  const prezzi = new Map(
    immobili.data.map((p) => [
      p.id,
      p.fact_sheet[0]
        ? { importo: Number(p.fact_sheet[0].price_amount), valuta: p.fact_sheet[0].price_currency }
        : null,
    ]),
  );

  // Fascia di interesse calcolata con regole fisse (src/lib/interesse.ts), sul prezzo attuale.
  // Prima i caldi, poi tiepidi e freddi; dentro la fascia dal più recente. Nessuno è nascosto.
  const valutati = contatti.data
    .map((c) => ({
      ...c,
      interesse: calcolaInteresse(
        // I contatti arrivati prima di questa versione hanno il budget scritto a mano.
        { ...c, budget_max: c.budget_max ?? (c.budget ? leggiBudget(c.budget) : null) },
        prezzi.get(c.property_id)?.importo ?? null,
      ),
    }))
    .sort((a, b) => ordineFascia(a.interesse.fascia) - ordineFascia(b.interesse.fascia));
  const perFascia = new Map<Fascia, number>(FASCE.map((f) => [f.valore, 0]));
  for (const c of valutati) perFascia.set(c.interesse.fascia, (perFascia.get(c.interesse.fascia) ?? 0) + 1);
  const mostrati = filtroFascia ? valutati.filter((c) => c.interesse.fascia === filtroFascia) : valutati;

  const link = (q: { immobile?: string; fascia?: string }) => {
    const p = new URLSearchParams();
    if (q.immobile) p.set("immobile", q.immobile);
    if (q.fascia) p.set("fascia", q.fascia);
    const qs = p.toString();
    return `/pannello/contatti${qs ? `?${qs}` : ""}`;
  };

  const filtroLink = (attivo: boolean) =>
    `inline-flex h-9 items-center rounded-full px-3.5 text-sm font-semibold ${
      attivo ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
    }`;

  return (
    <>
      {conContatti.length > 1 && (
        <nav aria-label="Filtra per immobile" className="flex flex-wrap gap-2">
          <Link href={link({ fascia: filtroFascia })} aria-current={!filtro ? "page" : undefined} className={filtroLink(!filtro)}>
            Tutti gli immobili
          </Link>
          {conContatti.map((p) => (
            <Link
              key={p.id}
              href={link({ immobile: p.id, fascia: filtroFascia })}
              aria-current={filtro === p.id ? "page" : undefined}
              className={filtroLink(filtro === p.id)}
            >
              {testo(p.title)} ({p.lead[0]?.count})
            </Link>
          ))}
        </nav>
      )}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <div className="flex min-w-0 flex-col gap-3.5 xl:flex-[1.6]">
          {valutati.length > 0 && (
            <nav aria-label="Filtra per interesse" className="flex flex-wrap items-center gap-2">
              <Link href={link({ immobile: filtro })} aria-current={!filtroFascia ? "page" : undefined} className={filtroLink(!filtroFascia)}>
                Tutti ({valutati.length})
              </Link>
              {FASCE.map((f) => (
                <Link
                  key={f.valore}
                  href={link({ immobile: filtro, fascia: f.valore })}
                  aria-current={filtroFascia === f.valore ? "page" : undefined}
                  className={filtroLink(filtroFascia === f.valore)}
                >
                  <span aria-hidden className={`mr-1.5 inline-block size-2 rounded-full ${PALLINO[f.valore]}`} />
                  {f.plurale} ({perFascia.get(f.valore)})
                </Link>
              ))}
            </nav>
          )}
          {valutati.length > 0 && mostrati.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
              Nessun contatto in questa fascia.
            </div>
          ) : contatti.data.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
              Nessun contatto ancora. Arrivano qui quando un compratore lascia i suoi dati dalla pagina di un immobile.
            </div>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {mostrati.map((c) => {
                const etichette = etichetteContatto(c, prezzi.get(c.property_id)?.valuta ?? "");
                return (
                  <li key={c.id}>
                    <article className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex flex-col">
                          <span className="flex items-center gap-2">
                            <strong className="text-base text-stone-900">{c.name}</strong>
                            {c.status === "nuovo" && (
                              <span className="inline-flex h-5 items-center rounded-full bg-[#0F5F5C] px-2 text-[11px] font-bold text-white">
                                NUOVO
                              </span>
                            )}
                          </span>
                          <span className="text-sm text-stone-600">
                            <Link href={`/pannello/immobili/${c.property_id}`} className="underline-offset-2 hover:underline">
                              {nomi.get(c.property_id) ?? "Immobile"}
                            </Link>
                            {" · "}
                            {quando(c.created_at)}
                            {c.agent?.name && <> · per {c.agent.name}</>}
                          </span>
                        </div>
                        <StatoContatto id={c.id} stato={c.status} />
                      </div>

                      <FasciaInteresse interesse={c.interesse} />

                      {etichette.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {etichette.map((e) => (
                            <span key={e} className="inline-flex h-7 items-center rounded-full bg-stone-100 px-2.5 text-xs font-medium text-stone-800">
                              {e}
                            </span>
                          ))}
                        </div>
                      )}

                      {c.summary && (
                        <div className="flex flex-col gap-1 rounded-xl bg-stone-50 px-3.5 py-3">
                          <span className="text-xs font-semibold text-stone-700">Riassunto della guida</span>
                          <p className="whitespace-pre-line text-sm text-stone-900">{c.summary}</p>
                        </div>
                      )}
                      {c.message && (
                        <div className="flex flex-col gap-1 rounded-xl bg-stone-50 px-3.5 py-3">
                          <span className="text-xs font-semibold text-stone-700">Messaggio</span>
                          <p className="whitespace-pre-line text-sm text-stone-900">{c.message}</p>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {c.phone && (
                          <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className={stileBottone()}>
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
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <section aria-labelledby="titolo-domande" className="flex min-w-0 flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 xl:flex-1">
          <div>
            <h2 id="titolo-domande" className="text-lg font-bold text-stone-900">Domande senza risposta</h2>
            <p className="text-sm text-stone-600">
              La guida non aveva il dato. Rispondi una volta e la prossima volta risponde da sola.
            </p>
          </div>
          {domande.data.length === 0 ? (
            <p className="text-sm text-stone-600">Nessuna domanda in attesa.</p>
          ) : (
            domande.data.map((d) => (
              <SchedaDomanda key={d.id} d={{ ...d, immobile: nomi.get(d.property_id) }} />
            ))
          )}
        </section>
        </div>
      </>
    );
  }

  export default function Contatti({ searchParams }: PageProps<"/pannello/contatti">) {
    return (
      <>
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Contatti</h1>
          <p className="text-stone-600">
            Chi ha lasciato i dati dalla pagina di un immobile. Prima i più pronti a comprare, poi tiepidi e freddi;
            dentro ogni fascia dal più recente.
          </p>
      </div>
      <Suspense fallback={<p className="text-stone-500">Caricamento…</p>}>
        <Elenco searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const PALLINO: Record<Fascia, string> = {
  caldo: "bg-red-600",
  tiepido: "bg-amber-500",
  freddo: "bg-sky-600",
};

const STILE_FASCIA: Record<Fascia, string> = {
  caldo: "bg-red-50 text-red-900",
  tiepido: "bg-amber-50 text-amber-900",
  freddo: "bg-sky-50 text-sky-900",
};

/** La fascia con il suo motivo, sempre visibile; il dettaglio dei punti si apre a richiesta. */
function FasciaInteresse({ interesse: i }: { interesse: Interesse }) {
  return (
    <details className={`group rounded-xl px-3.5 py-2.5 ${STILE_FASCIA[i.fascia]}`}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="flex items-center gap-1.5 font-bold">
          <span aria-hidden className={`size-2.5 rounded-full ${PALLINO[i.fascia]}`} />
          {i.etichetta}
        </span>
        <span>{i.perche}</span>
        <span className="ml-auto text-xs font-semibold underline underline-offset-2 group-open:hidden">Perché?</span>
      </summary>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {i.motivi.map((m) => (
          <li key={m.testo} className="flex gap-2">
            <span aria-hidden className="w-4 font-bold">{m.positivo ? "✓" : "–"}</span>
            <span>
              {m.testo}
              <span className="sr-only">{m.positivo ? " (conta)" : " (non conta)"}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs opacity-80">
        {i.punti} punti su 6, calcolati con regole fisse dalle risposte del modulo: budget in linea con il prezzo 2,
        mutuo approvato o non serve 2, compra entro 3 mesi 1, nessuna casa da vendere prima 1. Caldo da 5, tiepido da 3.
        Serve a decidere chi richiamare prima, non a scartare qualcuno.
      </p>
    </details>
  );
}
