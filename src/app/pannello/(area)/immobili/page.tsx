import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { SceltaVista } from "@/components/pannello/SceltaVista";
import { stileBottone } from "@/components/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { prezzoDa, valutaContatti } from "@/lib/pannello/contatti";
import { indirizziFoto, PASSI_TOTALI, passiImmobile } from "@/lib/pannello/immobili";
import { testo, uno } from "@/lib/pannello/testi";
import type { TestiPannello } from "@/lib/i18n/pannello";
import type { Lingua } from "@/lib/i18n/lingue";
import { pannelloIn } from "@/lib/pannello/lingua";
import { COOKIE_VISTA, vistaDa } from "@/lib/pannello/vista";

export async function generateMetadata() {
  const { t } = await pannelloIn();
  return { title: t.immobili.titolo };
}

const FILTRI = [
  { valore: undefined, chiave: "tutti" },
  { valore: "online", chiave: "online" },
  { valore: "draft", chiave: "draft" },
  { valore: "sold", chiave: "sold" },
] as const;

const ETICHETTA = {
  online: { chiave: "online", classe: "bg-successo-fondo text-successo-su-fondo" },
  draft: { chiave: "draft", classe: "bg-superficie text-testo-etichetta" },
  sold: { chiave: "sold", classe: "bg-scuro-tenue text-su-scuro" },
} as const;

function quando(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "Europe/Zurich" }).format(new Date(iso));
}

type Riga = {
  p: { id: string; title: Parameters<typeof testo>[0]; locality: string | null; status: string; updated_at: string; agent: { name: string } | null };
  src: string | undefined;
  stato: (typeof ETICHETTA)[keyof typeof ETICHETTA];
  n: { tutti: number; caldi: number };
  aperte: number;
  fatti: number;
  prossimo?: string;
  prezzo: string | null;
  superficie: string | null;
};

function Tabella({ righe, t, locale, lingua }: { righe: Riga[]; t: TestiPannello; locale: string; lingua: Lingua }) {
  const c = t.immobili.colonne;
  return (
    <div className="overflow-x-auto scheda">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-bordo bg-superficie-tenue text-xs font-semibold tracking-wide text-testo-tenue uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">{c.immobile}</th>
            <th scope="col" className="px-4 py-3">{c.stato}</th>
            <th scope="col" className="px-4 py-3 text-right">{c.prezzo}</th>
            <th scope="col" className="px-4 py-3 text-right">{c.superficie}</th>
            <th scope="col" className="px-4 py-3">{c.contatti}</th>
            <th scope="col" className="px-4 py-3">{c.domande}</th>
            <th scope="col" className="px-4 py-3">{c.segue}</th>
            <th scope="col" className="px-4 py-3">{c.aggiornato}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-bordo-tenue">
          {righe.map(({ p, src, stato, n, aperte, fatti, prezzo, superficie }) => (
            <tr key={p.id} className="relative hover:bg-superficie-tenue">
              <td className="px-4 py-3">
                <Link href={`/pannello/immobili/${p.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                  <span className="relative block h-10 w-14 shrink-0 overflow-hidden rounded-md bg-superficie-forte/70">
                    {src && <Image src={src} alt="" fill unoptimized sizes="56px" className="object-cover" />}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold text-testo">{testo(p.title, lingua)}</span>
                    {p.locality && <span className="text-testo-tenue">{p.locality}</span>}
                  </span>
                </Link>
              </td>
              <td className="px-4 py-3">
                <span className={`inline-block pastiglia whitespace-nowrap ${p.status === "draft" ? "bg-avviso-fondo text-avviso-su-fondo" : stato.classe}`}>
                  {p.status === "draft" ? t.immobili.bozzaBreve(fatti, PASSI_TOTALI) : t.comune.stati[stato.chiave]}
                </span>
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap text-testo-etichetta tabular-nums">{prezzo ?? "—"}</td>
              <td className="px-4 py-3 text-right whitespace-nowrap text-testo-etichetta tabular-nums">{superficie ?? "—"}</td>
              <td className="px-4 py-3 whitespace-nowrap text-testo-etichetta">
                {n.tutti}
                {n.caldi > 0 && <span className="text-caldo-testo"> · {t.comune.caldi(n.caldi)}</span>}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {aperte > 0 ? <span className="font-semibold text-domanda-testo">{t.immobili.aperte(aperte)}</span> : <span className="text-testo-spento">—</span>}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-testo-etichetta">{p.agent?.name ?? "—"}</td>
              <td className="px-4 py-3 whitespace-nowrap text-testo-tenue">{quando(p.updated_at, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Elenco({ searchParams }: { searchParams: PageProps<"/pannello/immobili">["searchParams"] }) {
  const { stato, vista: parametroVista } = await searchParams;
  const filtro = FILTRI.find((f) => f.valore && f.valore === stato)?.valore;
  const vista = vistaDa(parametroVista, (await cookies()).get(COOKIE_VISTA)?.value);
  const [{ supabase }, { lingua, t, locale }] = await Promise.all([agenteCorrente(), pannelloIn()]);

  const [immobili, contatti] = await Promise.all([
    supabase
      .from("property")
      .select(
        `id, title, locality, status, updated_at, overview_approved_at,
         fact_sheet (price_amount, price_currency, surface_m2, verified_at),
         room (approved_at), photo (storage_path, is_cover), question (status), agent (name)`,
      )
      .order("updated_at", { ascending: false }),
    supabase
      .from("lead")
      .select("id, property_id, budget, budget_max, mortgage, timing, must_sell")
      .limit(1000),
  ]);
  if (immobili.error) throw immobili.error;
  if (contatti.error) throw contatti.error;

  if (immobili.data.length === 0) {
    return (
      <div className="rounded-scheda border border-dashed border-bordo-campo bg-superficie p-8 text-center text-testo-tenue">
        {t.comune.nessunImmobile}
      </div>
    );
  }

  const prezzi = new Map(immobili.data.map((p) => [p.id, prezzoDa(p.fact_sheet)]));
  const perImmobile = new Map<string, { tutti: number; caldi: number }>();
  for (const c of valutaContatti(contatti.data, prezzi, lingua)) {
    const n = perImmobile.get(c.property_id) ?? { tutti: 0, caldi: 0 };
    n.tutti += 1;
    if (c.interesse.fascia === "caldo") n.caldi += 1;
    perImmobile.set(c.property_id, n);
  }

  const conta = (v?: string) => immobili.data.filter((p) => !v || p.status === v).length;
  const mostrati = immobili.data.filter((p) => !filtro || p.status === filtro);
  const srcFoto = await indirizziFoto(
    supabase,
    mostrati.map((p) => p.photo.find((f) => f.is_cover)?.storage_path),
  );

  const righe = mostrati.map((p) => {
    const s = uno(p.fact_sheet);
    return {
      p,
      src: srcFoto(p.photo.find((f) => f.is_cover)?.storage_path),
      stato: ETICHETTA[p.status as keyof typeof ETICHETTA] ?? ETICHETTA.draft,
      n: perImmobile.get(p.id) ?? { tutti: 0, caldi: 0 },
      aperte: p.question.filter((q) => q.status === "aperta").length,
      ...passiImmobile(p, t),
      prezzo: s ? `${new Intl.NumberFormat("de-CH").format(Number(s.price_amount))} ${s.price_currency}` : null,
      superficie: s ? `${Number(s.surface_m2)} m²` : null,
      dettagli: [
        p.locality,
        s ? `${new Intl.NumberFormat("de-CH").format(Number(s.price_amount))} ${s.price_currency}` : null,
        s ? `${Number(s.surface_m2)} m²` : null,
      ].filter(Boolean),
    };
  });

  const conDomande = immobili.data
    .map((p) => ({ p, n: p.question.filter((q) => q.status === "aperta").length }))
    .filter((x) => x.n > 0);
  const totaleDomande = conDomande.reduce((t, x) => t + x.n, 0);

  return (
    <>
      {totaleDomande > 0 && (
        <Link
          href={conDomande.length === 1 ? `/pannello/immobili/${conDomande[0].p.id}#domande` : "/pannello#domande"}
          className="flex items-center gap-3 rounded-controllo border border-domanda-bordo bg-domanda-fondo px-4 py-3.5 text-domanda-su-fondo hover:bg-domanda-fondo-hover"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" /></svg>
          <span className="flex-1">
            <strong>{t.immobili.domandeAvviso(totaleDomande)}</strong>
            {conDomande.length === 1 ? t.immobili.su(testo(conDomande[0].p.title, lingua)) : null}. {t.immobili.rispondiUnaVolta}
          </span>
          <span className="font-semibold">{t.immobili.vedi}</span>
        </Link>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label={t.immobili.filtraStato} className="flex flex-wrap gap-2">
        {FILTRI.map((f) => {
          const attivo = f.valore === filtro;
          return (
            <Link
              key={f.chiave}
              href={f.valore ? `/pannello/immobili?stato=${f.valore}` : "/pannello/immobili"}
              aria-current={attivo ? "page" : undefined}
              className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold ${
                attivo ? "bg-scuro text-su-scuro" : "border border-bordo-campo bg-superficie text-testo-etichetta hover:bg-superficie-tenue"
              }`}
            >
              {t.immobili.filtri[f.chiave]} ({conta(f.valore)})
            </Link>
          );
        })}
      </nav>
      <SceltaVista attiva={vista} stato={filtro} />
      </div>

      {mostrati.length === 0 ? (
        <div className="rounded-scheda border border-dashed border-bordo-campo bg-superficie p-8 text-center text-testo-tenue">
          {t.immobili.nessunoInStato}
        </div>
      ) : vista === "tabella" ? (
        <Tabella righe={righe} t={t} locale={locale} lingua={lingua} />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {righe.map(({ p, src, stato, n, aperte, fatti, prossimo, dettagli }) => {
            return (
              <li key={p.id}>
                <Link
                  href={`/pannello/immobili/${p.id}`}
                  className="flex h-full flex-col overflow-hidden scheda hover:border-bordo-campo hover:shadow-rilievo"
                >
                  <span className="relative block aspect-[16/10] bg-superficie-forte/70">
                    {src ? (
                      <Image
                        src={src}
                        alt=""
                        fill
                        unoptimized
                        sizes="(min-width: 1280px) 360px, (min-width: 640px) 50vw, 100vw"
                        className={`object-cover ${p.status === "sold" ? "opacity-80 grayscale-[70%]" : ""}`}
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-sm text-testo-tenue">
                        {t.immobili.nessunaCopertina}
                      </span>
                    )}
                    <span className={`absolute top-3 left-3 pastiglia shadow-rilievo ${stato.classe}`}>
                      {t.comune.stati[stato.chiave]}
                    </span>
                  </span>
                  <span className="flex flex-1 flex-col gap-2.5 p-4">
                    <span className="flex flex-col">
                      <span className="text-[17px] font-bold text-testo">{testo(p.title, lingua)}</span>
                      <span className="text-sm text-testo-tenue">{dettagli.join(" · ")}</span>
                    </span>
                    {p.status === "draft" ? (
                      <span className="flex flex-col gap-1.5">
                        <span className="flex justify-between text-sm font-semibold text-avviso-testo">
                          <span>{t.immobili.passiOnline(fatti, PASSI_TOTALI)}</span>
                        </span>
                        <span className="block h-1.5 overflow-hidden rounded-full bg-avviso-fondo" aria-hidden="true">
                          <span className="block h-full rounded-full bg-avviso" style={{ width: `${(fatti / PASSI_TOTALI) * 100}%` }} />
                        </span>
                        {prossimo && <span className="text-sm text-testo-tenue">{t.immobili.prossimoPasso(prossimo)}</span>}
                      </span>
                    ) : (
                      <span className="flex flex-wrap gap-2 text-sm">
                        <span className="rounded-lg bg-superficie-media px-2.5 py-1 text-testo-etichetta">
                          <strong>{t.comune.contatti(n.tutti)}</strong>
                          {n.caldi > 0 && <> · {t.comune.caldi(n.caldi)}</>}
                        </span>
                        {aperte > 0 && (
                          <span className="rounded-lg bg-domanda-fondo px-2.5 py-1 text-domanda-su-fondo">
                            <strong>{aperte}</strong> {t.immobili.domandeAperte(aperte)}
                          </span>
                        )}
                      </span>
                    )}
                    <span className="mt-auto text-sm text-testo-tenue">
                      {p.agent?.name ? t.immobili.segue(p.agent.name) : ""}{t.immobili.aggiornato(quando(p.updated_at, locale))}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default async function Immobili({ searchParams }: PageProps<"/pannello/immobili">) {
  const { t } = await pannelloIn();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-testo">{t.immobili.titolo}</h1>
          <p className="text-testo-tenue">{t.immobili.sottotitolo}</p>
        </div>
        <Link href="/pannello/immobili/nuovo" className={stileBottone()}>
          {t.comune.nuovoImmobile}
        </Link>
      </div>
      <Suspense fallback={<p className="text-testo-spento">{t.comune.caricamento}</p>}>
        <Elenco searchParams={searchParams} />
      </Suspense>
    </>
  );
}
