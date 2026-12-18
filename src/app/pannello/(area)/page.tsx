import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CAMPI_DOMANDA, SchedaDomanda } from "@/components/pannello/Domande";
import { Pallino, TESTO_FASCIA } from "@/components/pannello/Interesse";
import { Stato } from "@/components/pannello/Stato";
import { stileBottone } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { linkTelefono, prezzoDa, valutaContatti } from "@/lib/pannello/contatti";
import { testo, uno } from "@/lib/pannello/testi";
import { BUCKET_FOTO } from "@/lib/supabase/server";

export const metadata = { title: "Oggi" };

const FUSO = "Europe/Zurich";
const formatoGiorno = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: FUSO });
const formatoOra = new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: FUSO });

/** «alle 10:45» se è di oggi, «ieri», altrimenti il giorno. */
function quando(iso: string): string {
  const d = new Date(iso);
  const oggi = new Date();
  const ieri = new Date(oggi.getTime() - 86_400_000);
  if (formatoGiorno.format(d) === formatoGiorno.format(oggi)) return `oggi alle ${formatoOra.format(d)}`;
  if (formatoGiorno.format(d) === formatoGiorno.format(ieri)) return "ieri";
  return formatoGiorno.format(d);
}

function saluto(): string {
  const ora = Number(new Intl.DateTimeFormat("it-IT", { hour: "numeric", hourCycle: "h23", timeZone: FUSO }).format(new Date()));
  return ora < 13 ? "Buongiorno" : ora < 18 ? "Buon pomeriggio" : "Buonasera";
}

const plurale = (n: number, uno: string, tanti: string) => (n === 1 ? `1 ${uno}` : `${n} ${tanti}`);

const sezione = "flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white";
const testaSezione = "flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4";

const iconaTelefono = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
  </svg>
);

async function Contenuto() {
  const { supabase, agente } = await agenteCorrente();

  const [immobili, contatti, domande] = await Promise.all([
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
  ]);
  if (immobili.error) throw immobili.error;
  if (contatti.error) throw contatti.error;
  if (domande.error) throw domande.error;

  const nomi = new Map(immobili.data.map((p) => [p.id, testo(p.title)]));
  const prezzi = new Map(immobili.data.map((p) => [p.id, prezzoDa(p.fact_sheet)]));
  const daRichiamare = valutaContatti(contatti.data, prezzi);
  const caldi = daRichiamare.filter((c) => c.interesse.fascia === "caldo").length;

  // Cosa manca a ogni immobile: gli stessi punti della scheda immobile.
  const conPassi = immobili.data
    .filter((p) => p.status !== "sold")
    .map((p) => {
      const s = uno(p.fact_sheet);
      const passi = [
        { fatto: !!s, testo: "compila la scheda dati" },
        { fatto: !!s?.verified_at, testo: "verifica la scheda dati" },
        { fatto: p.room.some((r) => r.approved_at), testo: "approva una stanza" },
        { fatto: !!p.overview_approved_at, testo: "approva la presentazione" },
        { fatto: p.photo.some((f) => f.is_cover), testo: "scegli la foto di copertina" },
      ];
      return { p, fatti: passi.filter((x) => x.fatto).length, prossimo: passi.find((x) => !x.fatto)?.testo };
    });
  const daCompletare = conPassi.filter((x) => x.p.status !== "online");
  const mostrati = conPassi.slice(0, 4);

  const copertine = mostrati
    .map(({ p }) => p.photo.find((f) => f.is_cover)?.storage_path)
    .filter((x): x is string => !!x);
  const firmati = new Map<string, string>();
  const privati = copertine.filter((x) => !x.startsWith("/"));
  if (privati.length) {
    const { data } = await supabase.storage.from(BUCKET_FOTO).createSignedUrls(privati, 60 * 60);
    for (const f of data ?? []) if (f.path && f.signedUrl) firmati.set(f.path, f.signedUrl);
  }
  const srcFoto = (percorso: string | undefined) =>
    !percorso ? undefined : percorso.startsWith("/") ? percorso : firmati.get(percorso);

  const frase = [
    daRichiamare.length ? plurale(daRichiamare.length, "persona da richiamare", "persone da richiamare") : null,
    domande.data.length
      ? `${plurale(domande.data.length, "domanda", "domande")} a cui la guida non ha saputo rispondere`
      : null,
  ].filter(Boolean);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-sm text-stone-600 first-letter:uppercase">
            {new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: FUSO }).format(new Date())}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">
            {saluto()} {agente.nome}
          </h1>
          <p className="text-stone-600">
            {frase.length ? `Oggi: ${frase.join(" e ")}.` : "Niente in sospeso: nessuno da richiamare e nessuna domanda senza risposta."}
          </p>
        </div>
        <Link href="/pannello/immobili/nuovo" className={stileBottone()}>
          + Nuovo immobile
        </Link>
      </header>

      <section aria-label="Riepilogo" className="grid grid-cols-3 gap-2 sm:gap-4">
        <Riquadro titolo="Da richiamare" numero={daRichiamare.length} href="/pannello/contatti">
          {caldi > 0 ? <span className="font-semibold text-red-800">{plurale(caldi, "caldo", "caldi")}</span> : "nessun caldo"}
        </Riquadro>
        <Riquadro titolo="Domande senza risposta" numero={domande.data.length} href="#domande">
          {domande.data.length > 0 ? "rispondi qui sotto" : "tutto risposto"}
        </Riquadro>
        <Riquadro titolo="Immobili da completare" numero={daCompletare.length} href="/pannello/immobili">
          {daCompletare[0] ? (
            <span className="font-semibold text-amber-800">
              {testo(daCompletare[0].p.title)}: {daCompletare[0].fatti} di 5 passi
            </span>
          ) : (
            "tutti online"
          )}
        </Riquadro>
      </section>

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <section aria-labelledby="titolo-richiamare" className={`${sezione} xl:flex-[3]`}>
          <div className={testaSezione}>
            <h2 id="titolo-richiamare" className="text-lg font-bold text-stone-900">Da richiamare</h2>
            <Link href="/pannello/contatti" className="text-sm font-semibold text-[#0F5F5C] underline-offset-2 hover:underline">
              Tutti i contatti
            </Link>
          </div>
          {daRichiamare.length === 0 ? (
            <p className="px-5 py-4 text-stone-600">Nessun contatto nuovo. Quando un compratore lascia i suoi dati, lo trovi qui.</p>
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
                      {nomi.get(c.property_id) ?? "Immobile"} · {c.interesse.perche} · {quando(c.created_at)}
                    </span>
                  </div>
                  {c.phone ? (
                    <a
                      href={linkTelefono(c.phone)}
                      aria-label={`Chiama ${c.name}`}
                      className={`${stileBottone(c.interesse.fascia === "caldo" ? "primario" : "secondario")} h-10! shrink-0`}
                    >
                      {iconaTelefono}
                      <span className="hidden sm:inline">Chiama</span>
                    </a>
                  ) : (
                    <Link href={`/pannello/contatti?c=${c.id}`} className={`${stileBottone("secondario")} h-10! shrink-0`}>
                      Apri
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
          {daRichiamare.length > 6 && (
            <p className="border-t border-stone-100 px-5 py-3 text-sm text-stone-600">
              Altri {daRichiamare.length - 6} in{" "}
              <Link href="/pannello/contatti" className="font-semibold text-[#0F5F5C] underline">Contatti</Link>.
            </p>
          )}
        </section>

        <section id="domande" aria-labelledby="titolo-domande" className={`${sezione} scroll-mt-6 xl:flex-[2]`}>
          <div className="flex flex-col gap-1 border-b border-stone-100 px-5 py-4">
            <h2 id="titolo-domande" className="text-lg font-bold text-stone-900">Domande senza risposta</h2>
            <p className="text-sm text-stone-600">La guida non aveva il dato. Rispondi una volta e la prossima volta risponde da sola.</p>
          </div>
          {domande.data.length === 0 ? (
            <p className="px-5 py-4 text-stone-600">Nessuna domanda in attesa.</p>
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
          <h2 id="titolo-immobili" className="text-lg font-bold text-stone-900">I tuoi immobili</h2>
          <Link href="/pannello/immobili" className="text-sm font-semibold text-[#0F5F5C] underline-offset-2 hover:underline">
            Vedi tutti
          </Link>
        </div>
        {mostrati.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-stone-600">
            Nessun immobile ancora. Crea il primo con «Nuovo immobile».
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
                      <span className="flex h-full items-center justify-center px-2 text-center text-xs text-stone-600">Nessuna foto</span>
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5 pt-1">
                    <span className="truncate font-bold text-stone-900">{testo(p.title)}</span>
                    <span className="truncate text-sm text-stone-600">{p.locality}</span>
                    {p.status === "online" ? (
                      <span className="flex flex-wrap items-center gap-2 text-sm text-stone-700">
                        <Stato stato={p.status} />
                        {plurale(nContatti, "contatto", "contatti")}
                      </span>
                    ) : (
                      <span className="flex flex-col gap-1">
                        <span className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                          <span className="block h-1.5 w-20 overflow-hidden rounded-full bg-amber-100" aria-hidden="true">
                            <span className="block h-full rounded-full bg-amber-500" style={{ width: `${(fatti / 5) * 100}%` }} />
                          </span>
                          Bozza · {fatti} di 5 passi
                        </span>
                        {prossimo && <span className="text-xs text-stone-600 first-letter:uppercase">Prossimo: {prossimo}</span>}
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

export default function Oggi() {
  return (
    <Suspense fallback={<p className="text-stone-500">Caricamento…</p>}>
      <Contenuto />
    </Suspense>
  );
}
