import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CaricaFoto } from "@/components/pannello/CaricaFoto";
import { CondividiImmobile } from "@/components/pannello/CondividiImmobile";
import { CAMPI_DOMANDA, SchedaDomanda } from "@/components/pannello/Domande";
import { Modulo } from "@/components/pannello/Modulo";
import { Pallino, TESTO_FASCIA } from "@/components/pannello/Interesse";
import { Schede } from "@/components/pannello/Schede";
import { stileBottone, stileCampo, stileEtichetta, stileTesto } from "@/components/stili";
import { Stato } from "@/components/pannello/Stato";
import { Traduzioni } from "@/components/pannello/Traduzioni";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { urlSito } from "@/lib/pannello/condivisione";
import { prezzoDa, valutaContatti } from "@/lib/pannello/contatti";
import { elenco, testo, uno } from "@/lib/pannello/testi";
import type { TestiPannello } from "@/lib/i18n/pannello";
import { pannelloIn } from "@/lib/pannello/lingua";
import { LINGUE, NOMI_LINGUE, linguaO } from "@/lib/i18n/lingue";
import { BUCKET_FOTO } from "@/lib/supabase/server";
import {
  aggiungiStanza,
  approvaPresentazione,
  approvaStanza,
  bozzaPresentazione,
  cambiaStato,
  copertinaFoto,
  eliminaFoto,
  eliminaImmobile,
  eliminaStanza,
  salvaFoto,
  salvaImmobile,
  salvaPresentazione,
  salvaScheda,
  salvaStanza,
  verificaScheda,
} from "../azioni";

export async function generateMetadata() {
  const { t } = await pannelloIn();
  return { title: t.scheda.metaTitolo };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const sezione = "flex flex-col gap-5 scheda p-5 sm:p-6";

function Titolo({ titolo, testo: t }: { titolo: string; testo?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-lg font-bold text-testo">{titolo}</h2>
      {t && <p className="text-sm text-testo-tenue">{t}</p>}
    </div>
  );
}

function Punto({ fatto, children, t }: { fatto: boolean; children: React.ReactNode; t: TestiPannello }) {
  return (
    <li className={`flex items-center gap-2 text-sm ${fatto ? "text-successo-su-fondo" : "text-avviso-su-fondo"}`}>
      <span aria-hidden="true">{fatto ? "✓" : "!"}</span>
      <span className="sr-only">{fatto ? t.scheda.fatto : t.scheda.daFare}</span>
      {children}
    </li>
  );
}

function giorno(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "Europe/Zurich" }).format(new Date(iso));
}

/** Approvato / Da approvare / Da scrivere, per la presentazione. */
function StatoTesto({ approvato, scritto, t }: { approvato: boolean; scritto: boolean; t: TestiPannello }) {
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold ${
        approvato ? "bg-successo-fondo text-successo-su-fondo" : "bg-superficie-forte text-testo-etichetta"
      }`}
    >
      {approvato ? t.scheda.approvata : scritto ? t.scheda.daApprovare : t.scheda.daScrivere}
    </span>
  );
}

function formatoNumero(n: number | null | undefined): string {
  return n == null ? "" : String(Number(n));
}

function quando(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

async function Scheda({ params }: { params: PageProps<"/pannello/immobili/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [{ supabase, agente }, { lingua, t: tutti, locale }] = await Promise.all([agenteCorrente(), pannelloIn()]);
  const t = tutti.scheda;
  const c = t.campi;

  const { data: p, error } = await supabase
    .from("property")
    .select(
      `id, slug, title, locality, address, status, agent_id, suggested_questions, overview, overview_approved_at, language,
       fact_sheet (*),
       room (id, slug, position, name, story, approved_at),
       photo (id, storage_path, caption, position, is_cover, room_id),
       question (${CAMPI_DOMANDA})`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!p) notFound();

  const [{ data: agenti }, { data: ultimiContatti }] = await Promise.all([
    supabase.from("agent").select("id, name, slug").order("name"),
    supabase
      .from("lead")
      .select("id, property_id, name, budget, budget_max, mortgage, timing, must_sell, created_at")
      .eq("property_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const s = uno(p.fact_sheet);
  const stanze = [...p.room].sort((a, b) => a.position - b.position);
  const foto = [...p.photo].sort((a, b) => a.position - b.position);

  const privati = foto.map((f) => f.storage_path).filter((x) => !x.startsWith("/"));
  const url = new Map<string, string>();
  if (privati.length) {
    const { data } = await supabase.storage.from(BUCKET_FOTO).createSignedUrls(privati, 60 * 60);
    for (const f of data ?? []) if (f.path && f.signedUrl) url.set(f.path, f.signedUrl);
  }
  const srcFoto = (percorso: string) => (percorso.startsWith("/") ? percorso : url.get(percorso));

  const domande = p.question
    .filter((q) => q.status !== "ignorata")
    .sort((a, b) => b.times_asked - a.times_asked || b.last_asked_at.localeCompare(a.last_asked_at));
  const aperte = domande.filter((q) => q.status === "aperta");
  const risposte = domande.filter((q) => q.status === "risposta");

  const online = p.status === "online";
  const approvate = stanze.filter((r) => r.approved_at).length;
  // I testi si modificano nella lingua originale dell'immobile; le altre due le scrive l'AI.
  const lt = linguaO(p.language);
  const titolo = testo(p.title, lt);
  const presentazione = testo(p.overview, lt);
  const base = await urlSito();

  const nonApprovate = stanze.length - approvate;
  const copertina = (() => {
    const c = foto.find((f) => f.is_cover);
    return c ? srcFoto(c.storage_path) : undefined;
  })();
  const contatti = valutaContatti(ultimiContatti ?? [], new Map([[p.id, prezzoDa(s)]]), lingua).slice(0, 3);
  const passi = [
    { fatto: !!s?.verified_at, testo: s ? t.passoVerificata : t.passoDaCompilare, scheda: "dati" },
    { fatto: !!p.overview_approved_at, testo: p.overview_approved_at ? t.passoPresApprovata : presentazione ? t.passoPresDaApprovare : t.passoPresDaScrivere, scheda: "presentazione" },
    { fatto: foto.some((f) => f.is_cover), testo: foto.some((f) => f.is_cover) ? t.passoCopertina : t.passoSceltaCopertina, scheda: "stanze" },
    {
      fatto: stanze.length > 0 && nonApprovate === 0,
      testo: stanze.length === 0 ? t.passoNessunaStanza : t.passoStanze(approvate, stanze.length),
      scheda: "stanze",
    },
    {
      fatto: aperte.length === 0,
      testo: aperte.length === 0 ? t.passoNessunaDomanda : tutti.comune.domandeSenzaRisposta(aperte.length),
      scheda: "domande",
    },
  ];

  return (
    <>
      <div className="text-sm text-testo-tenue">
        <Link href="/pannello/immobili" className="underline">{tutti.menu.immobili}</Link> / {titolo}
      </div>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
        {copertina && (
          <span className="relative hidden h-20 w-28 shrink-0 overflow-hidden rounded-controllo bg-superficie-forte sm:block">
            <Image src={copertina} alt="" fill unoptimized sizes="112px" className="object-cover" />
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-testo">{titolo}</h1>
            <Stato stato={p.status} t={tutti} />
          </div>
          <p className="text-sm text-testo-tenue">
            {p.locality}
            {p.slug && (
              <>
                {t.paginaPubblica}
                {online ? (
                  <a href={`/i/${p.slug}`} target="_blank" className="font-semibold text-accento underline">
                    /i/{p.slug}
                  </a>
                ) : (
                  <span>/i/{p.slug}</span>
                )}
              </>
            )}
          </p>
        </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {p.status !== "online" && (
            <Modulo azione={cambiaStato} etichetta={t.pubblica} className="flex flex-col items-end gap-2">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="stato" value="online" />
            </Modulo>
          )}
          {p.status === "online" && (
            <>
              <Modulo azione={cambiaStato} etichetta={t.segnaVenduto} variante="secondario" conferma={t.siVenduto}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="stato" value="sold" />
              </Modulo>
              <Modulo azione={cambiaStato} etichetta={t.togliOnline} variante="secondario" conferma={t.siTogliOnline}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="stato" value="draft" />
              </Modulo>
            </>
          )}
        </div>
      </header>

      {online && !s?.verified_at && (
        <p role="alert" className="rounded-scheda border border-errore-bordo bg-errore-fondo p-4 text-sm text-errore-su-fondo">
          <strong>{t.sospesaTitolo}</strong> {t.sospesaTesto}
        </p>
      )}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <aside className="flex flex-col gap-4 xl:order-2 xl:w-80 xl:shrink-0">
          <section aria-labelledby="titolo-pronto" className="flex flex-col gap-3 scheda p-5">
            <h2 id="titolo-pronto" className="font-bold text-testo">{t.pronto}</h2>
            <ul className="flex flex-col gap-2.5">
              {passi.map((x) => (
                <Punto key={x.testo} fatto={x.fatto} t={tutti}>
                  {x.fatto ? (
                    x.testo
                  ) : (
                    <a href={`#${x.scheda}`} className="underline underline-offset-2">
                      {x.testo}
                    </a>
                  )}
                </Punto>
              ))}
            </ul>
            <p className="hidden text-sm text-testo-tenue xl:block">
              {t.prontoSpiega}
            </p>
          </section>
        </aside>

        <div className="min-w-0 flex-1">
          <Schede
            schede={[
              { id: "panoramica", nome: t.schede.panoramica },
              { id: "dati", nome: t.schede.dati, badge: s?.verified_at ? 0 : 1 },
              { id: "stanze", nome: t.schede.stanze, badge: nonApprovate },
              { id: "presentazione", nome: t.schede.presentazione, badge: p.overview_approved_at ? 0 : 1 },
              { id: "domande", nome: t.schede.domande, badge: aperte.length },
              ...(p.slug ? [{ id: "condividi", nome: t.schede.condividi }] : []),
              { id: "report", nome: t.schede.report },
            ]}
            etichetta={t.sezioni}
            pannelli={{
              panoramica: (
                <>
                  <section className={sezione}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Titolo titolo={t.cosaLegge} testo={t.cosaLeggeTesto} />
                      <StatoTesto approvato={!!p.overview_approved_at} scritto={!!presentazione} t={tutti} />
                    </div>
                    {presentazione ? (
                      <p className="line-clamp-5 whitespace-pre-line text-testo-etichetta">{presentazione}</p>
                    ) : (
                      <p className="text-testo-tenue">{t.nessunaPresentazione}</p>
                    )}
                    <a href="#presentazione" className={`${stileBottone("secondario")} self-start`}>
                      {presentazione ? tutti.comune.modifica : t.scrivilaAI}
                    </a>
                  </section>
                  <section className={sezione}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Titolo titolo={t.datiScheda} />
                      <span className="text-sm text-testo-tenue">
                        {s?.verified_at ? t.verificatiDa(s.verified_by ?? "", quando(s.verified_at, locale)) : s ? t.daVerificare : t.daCompilare}
                        {" · "}
                        <a href="#dati" className="font-semibold text-accento underline-offset-2 hover:underline">{tutti.comune.modifica}</a>
                      </span>
                    </div>
                    {s ? (
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                        {[
                          [c.prezzo, `${new Intl.NumberFormat("de-CH").format(Number(s.price_amount))} ${s.price_currency}`],
                          [c.superficieBreve, `${formatoNumero(s.surface_m2)} m²`],
                          [c.locali, formatoNumero(s.rooms_count)],
                          [c.piano, testo(s.floor, lt)],
                          [c.classe, s.energy_class],
                          [c.disponibile, testo(s.availability, lt)],
                        ].map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-sm text-testo-tenue">{k}</dt>
                            <dd className="font-semibold text-testo">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-testo-tenue">{t.schedaVuota}</p>
                    )}
                  </section>
                  <section className={sezione}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Titolo titolo={t.ultimiContatti} />
                      <Link href={`/pannello/contatti?immobile=${p.id}`} className="text-sm font-semibold text-accento underline-offset-2 hover:underline">
                        {tutti.comune.tuttiContatti}
                      </Link>
                    </div>
                    {contatti.length === 0 ? (
                      <p className="text-testo-tenue">{t.nessunContatto}</p>
                    ) : (
                      <ul className="flex flex-col divide-y divide-bordo-tenue">
                        {contatti.map((k) => (
                          <li key={k.id} className="flex items-center gap-3 py-2.5">
                            <Pallino fascia={k.interesse.fascia} />
                            <Link href={`/pannello/contatti?c=${k.id}`} className="flex-1 font-semibold text-testo underline-offset-2 hover:underline">
                              {k.name} <span className={`text-sm font-medium ${TESTO_FASCIA[k.interesse.fascia]}`}>· {k.interesse.etichetta}</span>
                            </Link>
                            <span className="text-sm text-testo-tenue">{giorno(k.created_at, locale)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              ),
              dati: (
                <>
                  <section className={sezione}>
                    <Titolo titolo={t.datiPrincipali} />
                    <Modulo azione={salvaImmobile} etichetta={tutti.comune.salva}>
                      <input type="hidden" name="id" value={p.id} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className={stileEtichetta}>
                          {tutti.comune.titolo}
                          <input name="titolo" required maxLength={120} defaultValue={titolo} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {tutti.comune.localita}
                          <input name="localita" required maxLength={80} defaultValue={p.locality} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          <span>
                            {tutti.comune.indirizzo} <span className="font-normal text-testo-spento">{tutti.comune.nonMostrato}</span>
                          </span>
                          <input name="indirizzo" maxLength={200} defaultValue={p.address ?? ""} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {tutti.comune.agenteImmobile}
                          <select name="agente" defaultValue={p.agent_id} className={stileCampo}>
                            {(agenti ?? []).map((a) => (
                              <option key={a.id} value={a.id}>{a.name}</option>
                            ))}
                          </select>
                        </label>
                        <label className={stileEtichetta}>
                          {tutti.comune.linguaTesti}
                          <select name="lingua" defaultValue={lt} className={stileCampo}>
                            {LINGUE.map((l) => (
                              <option key={l} value={l}>{NOMI_LINGUE[l]}</option>
                            ))}
                          </select>
                          <span className="font-normal text-testo-tenue">{tutti.comune.linguaTestiSpiega}</span>
                        </label>
                        <label className={`${stileEtichetta} sm:col-span-2`}>
                          {t.indirizzoPagina}
                          <span className="flex items-center gap-1 font-normal text-testo-tenue">
                            /i/
                            <input
                              name="slug"
                              defaultValue={p.slug ?? ""}
                              disabled={online}
                              pattern="[a-z0-9]+(-[a-z0-9]+)*"
                              maxLength={60}
                              className={stileCampo}
                            />
                          </span>
                          {online && <span className="font-normal text-testo-tenue">{t.slugBloccato}</span>}
                        </label>
                        <label className={`${stileEtichetta} sm:col-span-2`}>
                          <span>
                            {t.domandeSuggerite} <span className="font-normal text-testo-spento">{t.unaPerRiga5}</span>
                          </span>
                          <textarea name="domande" rows={3} defaultValue={elenco(p.suggested_questions, lt).join("\n")} className={stileTesto} />
                        </label>
                      </div>
                    </Modulo>
                  </section>
                  <section className={sezione}>
                    <Titolo titolo={t.schedaDati} testo={t.schedaDatiTesto} />
                    <Modulo azione={salvaScheda} etichetta={t.salvaScheda}>
                      <input type="hidden" name="id" value={p.id} />
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <label className={stileEtichetta}>
                          {c.prezzo}
                          <input name="prezzo" required inputMode="decimal" defaultValue={formatoNumero(s?.price_amount)} placeholder="485000" className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {c.valuta}
                          <select name="valuta" defaultValue={s?.price_currency ?? "CHF"} className={stileCampo}>
                            <option value="CHF">CHF</option>
                            <option value="EUR">EUR</option>
                          </select>
                        </label>
                        <label className={stileEtichetta}>
                          <span>
                            {c.spese} <span className="font-normal text-testo-spento">{c.seCiSono}</span>
                          </span>
                          <input name="spese" inputMode="decimal" defaultValue={formatoNumero(s?.monthly_fees_amount)} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {c.superficie}
                          <input name="superficie" required inputMode="decimal" defaultValue={formatoNumero(s?.surface_m2)} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {c.locali}
                          <input name="locali" required inputMode="numeric" defaultValue={formatoNumero(s?.rooms_count)} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {c.piano}
                          <input name="piano" required defaultValue={testo(s?.floor, lt)} placeholder={t.esempi.piano} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {c.ascensore}
                          <select name="ascensore" defaultValue={s ? (s.has_elevator ? "si" : "no") : ""} required className={stileCampo}>
                            <option value="" disabled>{c.scegli}</option>
                            <option value="si">{tutti.comune.si}</option>
                            <option value="no">{tutti.comune.no}</option>
                          </select>
                        </label>
                        <label className={stileEtichetta}>
                          {c.classe}
                          <input name="classe" required maxLength={10} defaultValue={s?.energy_class ?? ""} placeholder="B" className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {c.anno}
                          <input name="anno" inputMode="numeric" defaultValue={formatoNumero(s?.year_built)} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {c.riscaldamento}
                          <input name="riscaldamento" required defaultValue={testo(s?.heating, lt)} placeholder={t.esempi.riscaldamento} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          {c.disponibilita}
                          <input name="disponibilita" required defaultValue={testo(s?.availability, lt)} placeholder={t.esempi.disponibilita} className={stileCampo} />
                        </label>
                      </div>
                      <label className={stileEtichetta}>
                        <span>
                          {t.cosaSa} <span className="font-normal text-testo-spento">{t.unaNotaPerRiga}</span>
                        </span>
                        <textarea
                          name="note"
                          rows={6}
                          defaultValue={elenco(s?.notes, lt).join("\n")}
                          placeholder={t.esempi.note}
                          className={stileTesto}
                        />
                        <span className="font-normal text-testo-tenue">
                          {t.cosaSaSpiega}
                        </span>
                      </label>
                    </Modulo>
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-controllo bg-superficie-tenue p-4">
                      <p className="text-sm">
                        {s?.verified_at ? (
                          <span className="text-successo-su-fondo">
                            <strong>{t.verificata}</strong>{t.verificataDa(s.verified_by ?? "", quando(s.verified_at, locale))}
                          </span>
                        ) : (
                          <span className="text-testo-secondario">
                            <strong>{t.nonVerificata}</strong>{t.nonVerificataTesto(online)}
                          </span>
                        )}
                      </p>
                      {s && !s.verified_at && (
                        <Modulo azione={verificaScheda} etichetta={t.confermo} className="flex flex-col gap-2">
                          <input type="hidden" name="id" value={p.id} />
                        </Modulo>
                      )}
                    </div>
                    {s?.verified_at && (
                      <Traduzioni
                        originale={lt}
                        tabella="fact_sheet"
                        id={p.id}
                        campi={[
                          { nome: "floor", etichetta: c.piano, valore: s.floor, tipo: "riga" },
                          { nome: "heating", etichetta: c.riscaldamento, valore: s.heating, tipo: "riga" },
                          { nome: "availability", etichetta: c.disponibilita, valore: s.availability, tipo: "riga" },
                          { nome: "notes", etichetta: t.noteTraduzione, valore: s.notes, tipo: "elenco" },
                        ]}
                      />
                    )}
                  </section>
                  {!online && (
                    <section className={sezione}>
                      <Titolo titolo={t.eliminaImmobile} testo={t.eliminaTesto} />
                      <Modulo azione={eliminaImmobile} etichetta={t.eliminaImmobile} variante="pericolo" conferma={t.siEliminaSempre} className="flex flex-col gap-2">
                        <input type="hidden" name="id" value={p.id} />
                      </Modulo>
                    </section>
                  )}
                </>
              ),
              stanze: (
                <>
                  <section className={sezione}>
                    <Titolo
                      titolo={t.stanze}
                      testo={t.stanzeTesto(approvate, stanze.length)}
                    />
                    {stanze.map((r) => (
                      <div key={r.id} className="flex flex-col gap-3 rounded-controllo border border-bordo p-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="font-semibold text-testo">{testo(r.name, lt)}</h3>
                          <span
                            className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${
                              r.approved_at ? "bg-successo-fondo text-successo-su-fondo" : "bg-superficie-forte text-testo-etichetta"
                            }`}
                          >
                            {r.approved_at ? t.approvata : t.daApprovare}
                          </span>
                          <span className="text-sm text-testo-tenue">
                            {t.nFoto(foto.filter((f) => f.room_id === r.id).length)}
                          </span>
                        </div>
                        <Modulo azione={salvaStanza} etichetta={tutti.comune.salva} variante="secondario" className="flex flex-col gap-3">
                          <input type="hidden" name="stanza" value={r.id} />
                          <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                            <label className={stileEtichetta}>
                              {t.nome}
                              <input name="nome" required maxLength={60} defaultValue={testo(r.name, lt)} className={stileCampo} />
                            </label>
                            <label className={stileEtichetta}>
                              {t.ordine}
                              <input name="posizione" inputMode="numeric" defaultValue={r.position} className={stileCampo} />
                            </label>
                          </div>
                          <label className={stileEtichetta}>
                            {t.testoStanza}
                            <textarea
                              name="racconto"
                              rows={4}
                              maxLength={2000}
                              defaultValue={testo(r.story, lt)}
                              placeholder={t.esempi.racconto}
                              className={stileTesto}
                            />
                          </label>
                        </Modulo>
                        <div className="flex flex-wrap gap-2 border-t border-bordo-tenue pt-3">
                          <Modulo azione={approvaStanza} etichetta={r.approved_at ? t.togliApprovazione : t.approvaTesto} variante={r.approved_at ? "secondario" : "primario"} className="flex flex-col gap-2">
                            <input type="hidden" name="stanza" value={r.id} />
                            <input type="hidden" name="approva" value={r.approved_at ? "no" : "si"} />
                          </Modulo>
                          <Modulo azione={eliminaStanza} etichetta={t.eliminaStanza} variante="pericolo" conferma={tutti.comune.siElimina} className="flex flex-col gap-2">
                            <input type="hidden" name="stanza" value={r.id} />
                          </Modulo>
                        </div>
                        {r.approved_at && (
                          <Traduzioni
                            originale={lt}
                            tabella="room"
                            id={r.id}
                            campi={[
                              { nome: "name", etichetta: t.nome, valore: r.name, tipo: "riga" },
                              { nome: "story", etichetta: t.testoStanza, valore: r.story },
                            ]}
                          />
                        )}
                      </div>
                    ))}
                    <Modulo azione={aggiungiStanza} etichetta={t.aggiungiStanza} variante="secondario" svuota className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <input type="hidden" name="id" value={p.id} />
                      <label className={`${stileEtichetta} flex-1`}>
                        {t.nuovaStanza}
                        <input name="nome" required maxLength={60} placeholder={t.esempi.stanza} className={stileCampo} />
                      </label>
                    </Modulo>
                  </section>
                  <section className={sezione}>
                    <Titolo titolo={t.foto} testo={t.fotoTesto} />
                    <CaricaFoto propertyId={p.id} stanze={stanze.map((r) => ({ id: r.id, nome: testo(r.name, lt) }))} />
                    {foto.length > 0 && (
                      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {foto.map((f) => {
                          const src = srcFoto(f.storage_path);
                          return (
                            <li key={f.id} className="flex flex-col gap-3 rounded-controllo border border-bordo p-3">
                              <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-superficie-forte">
                                {src && <Image src={src} alt={testo(f.caption, lt)} fill unoptimized sizes="320px" className="object-cover" />}
                                {f.is_cover && (
                                  <span className="absolute top-2 left-2 rounded-full bg-superficie/95 px-2.5 py-1 text-xs font-semibold text-testo">
                                    {t.copertina}
                                  </span>
                                )}
                              </div>
                              <Modulo azione={salvaFoto} etichetta={tutti.comune.salva} variante="secondario" className="flex flex-col gap-2">
                                <input type="hidden" name="foto" value={f.id} />
                                <label className={stileEtichetta}>
                                  {t.stanza}
                                  <select name="stanza" defaultValue={f.room_id ?? ""} className={stileCampo}>
                                    <option value="">{tutti.comune.nessuna}</option>
                                    {stanze.map((r) => (
                                      <option key={r.id} value={r.id}>{testo(r.name, lt)}</option>
                                    ))}
                                  </select>
                                </label>
                                <label className={stileEtichetta}>
                                  <span>
                                    {t.descrizione} <span className="font-normal text-testo-spento">{t.perChiNonVede}</span>
                                  </span>
                                  <input name="didascalia" maxLength={200} defaultValue={testo(f.caption, lt)} className={stileCampo} />
                                </label>
                              </Modulo>
                              <div className="flex flex-wrap gap-2">
                                {!f.is_cover && (
                                  <Modulo azione={copertinaFoto} etichetta={t.usaCopertina} variante="secondario" className="flex flex-col gap-2">
                                    <input type="hidden" name="foto" value={f.id} />
                                  </Modulo>
                                )}
                                <Modulo azione={eliminaFoto} etichetta={tutti.comune.elimina} variante="pericolo" conferma={tutti.comune.siElimina} className="flex flex-col gap-2">
                                  <input type="hidden" name="foto" value={f.id} />
                                </Modulo>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>
                </>
              ),
              presentazione: (
                <section className={sezione}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <Titolo
                      titolo={t.presentazione}
                      testo={t.presentazioneTesto}
                    />
                    <span
                      className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold ${
                        p.overview_approved_at ? "bg-successo-fondo text-successo-su-fondo" : "bg-superficie-forte text-testo-etichetta"
                      }`}
                    >
                      {p.overview_approved_at ? t.approvata : presentazione ? t.daApprovare : t.daScrivere}
                    </span>
                  </div>
                  <Modulo
                    azione={bozzaPresentazione}
                    etichetta={presentazione ? t.riscriviAI : t.scriviAI}
                    variante={presentazione ? "secondario" : "primario"}
                    conferma={presentazione ? t.siSostituisci : undefined}
                    className="flex flex-col gap-2"
                  >
                    <input type="hidden" name="id" value={p.id} />
                    <p className="text-sm text-testo-tenue">
                      {t.usaSolo(!!s)}
                    </p>
                  </Modulo>
                  {/* La chiave cambia con il testo: dopo una bozza dell'AI il campo mostra il testo nuovo. */}
                  <Modulo key={presentazione} azione={salvaPresentazione} etichetta={tutti.comune.salva} variante="secondario" className="flex flex-col gap-3">
                    <input type="hidden" name="id" value={p.id} />
                    <label className={stileEtichetta}>
                      {t.testoPresentazione}
                      <textarea
                        name="presentazione"
                        rows={7}
                        maxLength={1500}
                        defaultValue={presentazione}
                        placeholder={t.esempi.presentazione}
                        className={stileTesto}
                      />
                    </label>
                  </Modulo>
                  {presentazione && (
                    <div className="flex flex-wrap gap-2 border-t border-bordo-tenue pt-3">
                      <Modulo
                        azione={approvaPresentazione}
                        etichetta={p.overview_approved_at ? t.togliApprovazione : t.approvaPresentazione}
                        variante={p.overview_approved_at ? "secondario" : "primario"}
                        className="flex flex-col gap-2"
                      >
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="approva" value={p.overview_approved_at ? "no" : "si"} />
                      </Modulo>
                    </div>
                  )}
                  {p.overview_approved_at && (
                    <Traduzioni
                      originale={lt}
                      tabella="property"
                      id={p.id}
                      campi={[{ nome: "overview", etichetta: t.testoPresentazione, valore: p.overview, tipo: "testo" }]}
                    />
                  )}
                </section>
              ),
              domande: (
                  <section className={sezione}>
                    <Titolo
                      titolo={t.domandeTitolo}
                      testo={t.domandeTesto}
                    />
                    {aperte.length > 0 && (
                      <div className="flex flex-col gap-3 rounded-controllo border border-domanda-bordo bg-domanda-fondo p-4">
                        <span className="font-semibold text-domanda-su-fondo">
                          {tutti.comune.domandeSenzaRisposta(aperte.length)}
                        </span>
                        {aperte.map((d) => (
                          <SchedaDomanda key={d.id} d={d} />
                        ))}
                      </div>
                    )}
                    {domande.length === 0 && (
                      <p className="text-testo-tenue">{t.nessunaDomanda}</p>
                    )}
                    {risposte.length > 0 && (
                      <details className="rounded-controllo bg-superficie-tenue px-4 py-3" open={aperte.length === 0}>
                        <summary className="cursor-pointer text-sm font-semibold text-testo-etichetta">
                          {t.giaRisposte(risposte.length)}
                        </summary>
                        <div className="mt-3 flex flex-col gap-3">
                          {risposte.map((d) => (
                            <SchedaDomanda key={d.id} d={d} />
                          ))}
                        </div>
                      </details>
                    )}
                  </section>
              ),
              condividi: (
                <>
                {p.slug && (
                  <section className={sezione}>
                    <Titolo
                      titolo={t.linkQr}
                      testo={online ? t.linkQrOnline : t.linkQrBozza}
                    />
                    <CondividiImmobile
                      id={p.id}
                      base={base}
                      slug={p.slug}
                      titolo={titolo}
                      localita={p.locality}
                      agenzia={agente.agenzia}
                      agenti={(agenti ?? []).map((a) => ({ id: a.id, nome: a.name, slug: a.slug }))}
                      agenteImmobile={p.agent_id}
                      lingua={lingua}
                      titoli={{ it: testo(p.title, "it"), es: testo(p.title, "es"), en: testo(p.title, "en") }}
                    />
                  </section>
                )}
                </>
              ),
              report: (
                <section className={sezione}>
                  <Titolo titolo={tutti.report.titolo} testo={tutti.report.spiega} />
                  <Link href={`/pannello/report/${p.id}`} className={`${stileBottone()} self-start`}>
                    {tutti.report.prepara}
                  </Link>
                </section>
              ),
            }}
          />
        </div>
      </div>
      <p className="text-xs text-testo-spento">{t.connesso(agente.nome)}</p>
    </>
  );
}

export default async function PaginaScheda({ params }: PageProps<"/pannello/immobili/[id]">) {
  const { t } = await pannelloIn();
  return (
    <Suspense fallback={<p className="text-testo-spento">{t.comune.caricamento}</p>}>
      <Scheda params={params} />
    </Suspense>
  );
}
