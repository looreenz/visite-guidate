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
import { stileBottone, stileCampo, stileEtichetta, stileTesto } from "@/components/pannello/stili";
import { Stato } from "@/components/pannello/Stato";
import { Traduzioni } from "@/components/pannello/Traduzioni";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { urlSito } from "@/lib/pannello/condivisione";
import { prezzoDa, valutaContatti } from "@/lib/pannello/contatti";
import { elenco, testo, uno } from "@/lib/pannello/testi";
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

export const metadata = { title: "Scheda immobile" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const sezione = "flex flex-col gap-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6";

function Titolo({ titolo, testo: t }: { titolo: string; testo?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-lg font-bold text-stone-900">{titolo}</h2>
      {t && <p className="text-sm text-stone-600">{t}</p>}
    </div>
  );
}

function Punto({ fatto, children }: { fatto: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-center gap-2 text-sm ${fatto ? "text-emerald-900" : "text-amber-900"}`}>
      <span aria-hidden="true">{fatto ? "✓" : "!"}</span>
      <span className="sr-only">{fatto ? "Fatto:" : "Da fare:"}</span>
      {children}
    </li>
  );
}

function giorno(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "Europe/Zurich" }).format(new Date(iso));
}

/** Approvato / Da approvare / Da scrivere, per la presentazione. */
function StatoTesto({ approvato, scritto }: { approvato: boolean; scritto: boolean }) {
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold ${
        approvato ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-800"
      }`}
    >
      {approvato ? "Approvata" : scritto ? "Da approvare" : "Da scrivere"}
    </span>
  );
}

function formatoNumero(n: number | null | undefined): string {
  return n == null ? "" : String(Number(n));
}

function quando(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

async function Scheda({ params }: { params: PageProps<"/pannello/immobili/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase, agente } = await agenteCorrente();

  const { data: p, error } = await supabase
    .from("property")
    .select(
      `id, slug, title, locality, address, status, agent_id, suggested_questions, overview, overview_approved_at,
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
  const titolo = testo(p.title);
  const presentazione = testo(p.overview);
  const base = await urlSito();

  const nonApprovate = stanze.length - approvate;
  const copertina = (() => {
    const c = foto.find((f) => f.is_cover);
    return c ? srcFoto(c.storage_path) : undefined;
  })();
  const contatti = valutaContatti(ultimiContatti ?? [], new Map([[p.id, prezzoDa(s)]])).slice(0, 3);
  const passi = [
    { fatto: !!s?.verified_at, testo: s ? "Scheda dati verificata" : "Scheda dati da compilare", scheda: "dati" },
    { fatto: !!p.overview_approved_at, testo: p.overview_approved_at ? "Presentazione approvata" : presentazione ? "Presentazione da approvare" : "Presentazione da scrivere", scheda: "presentazione" },
    { fatto: foto.some((f) => f.is_cover), testo: foto.some((f) => f.is_cover) ? "Foto di copertina" : "Scegli la foto di copertina", scheda: "stanze" },
    {
      fatto: stanze.length > 0 && nonApprovate === 0,
      testo: stanze.length === 0 ? "Nessuna stanza" : `${approvate} di ${stanze.length} stanze approvate`,
      scheda: "stanze",
    },
    {
      fatto: aperte.length === 0,
      testo: aperte.length === 0 ? "Nessuna domanda in sospeso" : `${aperte.length} ${aperte.length === 1 ? "domanda" : "domande"} senza risposta`,
      scheda: "domande",
    },
  ];

  return (
    <>
      <div className="text-sm text-stone-600">
        <Link href="/pannello/immobili" className="underline">Immobili</Link> / {titolo}
      </div>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
        {copertina && (
          <span className="relative hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-stone-200 sm:block">
            <Image src={copertina} alt="" fill unoptimized sizes="112px" className="object-cover" />
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-stone-900">{titolo}</h1>
            <Stato stato={p.status} />
          </div>
          <p className="text-sm text-stone-600">
            {p.locality}
            {p.slug && (
              <>
                {" · pagina pubblica: "}
                {online ? (
                  <a href={`/i/${p.slug}`} target="_blank" className="font-semibold text-[#0F5F5C] underline">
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
            <Modulo azione={cambiaStato} etichetta="Pubblica" className="flex flex-col items-end gap-2">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="stato" value="online" />
            </Modulo>
          )}
          {p.status === "online" && (
            <>
              <Modulo azione={cambiaStato} etichetta="Segna come venduto" variante="secondario" conferma="Sì, venduto">
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="stato" value="sold" />
              </Modulo>
              <Modulo azione={cambiaStato} etichetta="Togli da online" variante="secondario" conferma="Sì, togli da online">
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="stato" value="draft" />
              </Modulo>
            </>
          )}
        </div>
      </header>

      {online && !s?.verified_at && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <strong>La pagina pubblica è sospesa:</strong> la scheda dati è cambiata dopo la verifica. Controlla i valori e conferma di nuovo la scheda per rimetterla online.
        </p>
      )}

      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        <aside className="flex flex-col gap-4 xl:order-2 xl:w-80 xl:shrink-0">
          <section aria-labelledby="titolo-pronto" className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5">
            <h2 id="titolo-pronto" className="font-bold text-stone-900">Pronto per i compratori</h2>
            <ul className="flex flex-col gap-2.5">
              {passi.map((x) => (
                <Punto key={x.testo} fatto={x.fatto}>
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
            <p className="hidden text-sm text-stone-600 xl:block">
              Per andare online basta la scheda verificata. La guida racconta solo le stanze approvate e apre con la presentazione solo se è approvata.
            </p>
          </section>
        </aside>

        <div className="min-w-0 flex-1">
          <Schede
            schede={[
              { id: "panoramica", nome: "Panoramica" },
              { id: "dati", nome: "Dati e note", badge: s?.verified_at ? 0 : 1 },
              { id: "stanze", nome: "Stanze e foto", badge: nonApprovate },
              { id: "presentazione", nome: "Presentazione", badge: p.overview_approved_at ? 0 : 1 },
              { id: "domande", nome: "Domande", badge: aperte.length },
              ...(p.slug ? [{ id: "condividi", nome: "Link e QR" }] : []),
            ]}
            pannelli={{
              panoramica: (
                <>
                  <section className={sezione}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Titolo titolo="Cosa legge il compratore" testo="La presentazione, subito dopo il saluto della guida." />
                      <StatoTesto approvato={!!p.overview_approved_at} scritto={!!presentazione} />
                    </div>
                    {presentazione ? (
                      <p className="line-clamp-5 whitespace-pre-line text-stone-800">{presentazione}</p>
                    ) : (
                      <p className="text-stone-600">Ancora nessuna presentazione.</p>
                    )}
                    <a href="#presentazione" className={`${stileBottone("secondario")} self-start`}>
                      {presentazione ? "Modifica" : "Scrivila con l'AI"}
                    </a>
                  </section>
                  <section className={sezione}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Titolo titolo="Dati della scheda" />
                      <span className="text-sm text-stone-600">
                        {s?.verified_at ? `Verificati da ${s.verified_by} il ${quando(s.verified_at)}` : s ? "Da verificare" : "Da compilare"}
                        {" · "}
                        <a href="#dati" className="font-semibold text-[#0F5F5C] underline-offset-2 hover:underline">Modifica</a>
                      </span>
                    </div>
                    {s ? (
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
                        {[
                          ["Prezzo", `${new Intl.NumberFormat("de-CH").format(Number(s.price_amount))} ${s.price_currency}`],
                          ["Superficie", `${formatoNumero(s.surface_m2)} m²`],
                          ["Locali", formatoNumero(s.rooms_count)],
                          ["Piano", testo(s.floor)],
                          ["Classe energetica", s.energy_class],
                          ["Disponibile", testo(s.availability)],
                        ].map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-sm text-stone-600">{k}</dt>
                            <dd className="font-semibold text-stone-900">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-stone-600">La scheda dati è vuota: senza, la guida non può rispondere.</p>
                    )}
                  </section>
                  <section className={sezione}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <Titolo titolo="Ultimi contatti" />
                      <Link href={`/pannello/contatti?immobile=${p.id}`} className="text-sm font-semibold text-[#0F5F5C] underline-offset-2 hover:underline">
                        Tutti i contatti
                      </Link>
                    </div>
                    {contatti.length === 0 ? (
                      <p className="text-stone-600">Nessun contatto ancora.</p>
                    ) : (
                      <ul className="flex flex-col divide-y divide-stone-100">
                        {contatti.map((c) => (
                          <li key={c.id} className="flex items-center gap-3 py-2.5">
                            <Pallino fascia={c.interesse.fascia} />
                            <Link href={`/pannello/contatti?c=${c.id}`} className="flex-1 font-semibold text-stone-900 underline-offset-2 hover:underline">
                              {c.name} <span className={`text-sm font-medium ${TESTO_FASCIA[c.interesse.fascia]}`}>· {c.interesse.etichetta}</span>
                            </Link>
                            <span className="text-sm text-stone-600">{giorno(c.created_at)}</span>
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
                    <Titolo titolo="Dati principali" />
                    <Modulo azione={salvaImmobile} etichetta="Salva">
                      <input type="hidden" name="id" value={p.id} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className={stileEtichetta}>
                          Titolo
                          <input name="titolo" required maxLength={120} defaultValue={titolo} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Località
                          <input name="localita" required maxLength={80} defaultValue={p.locality} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          <span>
                            Indirizzo <span className="font-normal text-stone-500">(non mostrato ai compratori)</span>
                          </span>
                          <input name="indirizzo" maxLength={200} defaultValue={p.address ?? ""} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Agente che segue l&apos;immobile
                          <select name="agente" defaultValue={p.agent_id} className={stileCampo}>
                            {(agenti ?? []).map((a) => (
                              <option key={a.id} value={a.id}>{a.name}</option>
                            ))}
                          </select>
                        </label>
                        <label className={`${stileEtichetta} sm:col-span-2`}>
                          Indirizzo della pagina
                          <span className="flex items-center gap-1 font-normal text-stone-600">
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
                          {online && <span className="font-normal text-stone-600">Non si cambia mentre l&apos;immobile è online.</span>}
                        </label>
                        <label className={`${stileEtichetta} sm:col-span-2`}>
                          <span>
                            Domande suggerite sotto la chat <span className="font-normal text-stone-500">(una per riga, massimo 5)</span>
                          </span>
                          <textarea name="domande" rows={3} defaultValue={elenco(p.suggested_questions).join("\n")} className={stileTesto} />
                        </label>
                      </div>
                    </Modulo>
                  </section>
                  <section className={sezione}>
                    <Titolo titolo="Scheda dati" testo="La guida copia questi valori così come sono: non arrotonda e non calcola." />
                    <Modulo azione={salvaScheda} etichetta="Salva la scheda">
                      <input type="hidden" name="id" value={p.id} />
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <label className={stileEtichetta}>
                          Prezzo
                          <input name="prezzo" required inputMode="decimal" defaultValue={formatoNumero(s?.price_amount)} placeholder="485000" className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Valuta
                          <select name="valuta" defaultValue={s?.price_currency ?? "CHF"} className={stileCampo}>
                            <option value="CHF">CHF</option>
                            <option value="EUR">EUR</option>
                          </select>
                        </label>
                        <label className={stileEtichetta}>
                          <span>
                            Spese mensili <span className="font-normal text-stone-500">(se ci sono)</span>
                          </span>
                          <input name="spese" inputMode="decimal" defaultValue={formatoNumero(s?.monthly_fees_amount)} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Superficie (m²)
                          <input name="superficie" required inputMode="decimal" defaultValue={formatoNumero(s?.surface_m2)} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Locali
                          <input name="locali" required inputMode="numeric" defaultValue={formatoNumero(s?.rooms_count)} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Piano
                          <input name="piano" required defaultValue={testo(s?.floor)} placeholder="3° di 5" className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Ascensore
                          <select name="ascensore" defaultValue={s ? (s.has_elevator ? "si" : "no") : ""} required className={stileCampo}>
                            <option value="" disabled>Scegli</option>
                            <option value="si">Sì</option>
                            <option value="no">No</option>
                          </select>
                        </label>
                        <label className={stileEtichetta}>
                          Classe energetica
                          <input name="classe" required maxLength={10} defaultValue={s?.energy_class ?? ""} placeholder="B" className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Anno di costruzione
                          <input name="anno" inputMode="numeric" defaultValue={formatoNumero(s?.year_built)} className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Riscaldamento
                          <input name="riscaldamento" required defaultValue={testo(s?.heating)} placeholder="Pompa di calore" className={stileCampo} />
                        </label>
                        <label className={stileEtichetta}>
                          Disponibilità
                          <input name="disponibilita" required defaultValue={testo(s?.availability)} placeholder="Da marzo 2027" className={stileCampo} />
                        </label>
                      </div>
                      <label className={stileEtichetta}>
                        <span>
                          Cosa sa la guida <span className="font-normal text-stone-500">(una nota per riga)</span>
                        </span>
                        <textarea
                          name="note"
                          rows={6}
                          defaultValue={elenco(s?.notes).join("\n")}
                          placeholder={"Posto auto coperto incluso nel prezzo.\nLa cucina resta arredata, con gli elettrodomestici.\nFibra ottica già collegata."}
                          className={stileTesto}
                        />
                        <span className="font-normal text-stone-600">
                          Impianti, cosa resta nella casa, posto auto, lavori fatti, esposizione, condominio, cosa c&apos;è intorno. Scrivi fatti, non giudizi o promesse: «zona tranquilla» o «prezzo trattabile» la guida li ripeterebbe ai compratori.
                        </span>
                      </label>
                    </Modulo>
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-stone-50 p-4">
                      <p className="text-sm">
                        {s?.verified_at ? (
                          <span className="text-emerald-900">
                            <strong>Verificata</strong> da {s.verified_by} il {quando(s.verified_at)}.
                          </span>
                        ) : (
                          <span className="text-stone-700">
                            <strong>Non ancora verificata.</strong> Se cambi un valore dopo la verifica, va confermata di nuovo{online ? ": intanto la pagina pubblica è sospesa" : ""}.
                          </span>
                        )}
                      </p>
                      {s && !s.verified_at && (
                        <Modulo azione={verificaScheda} etichetta="Confermo che è tutto corretto" className="flex flex-col gap-2">
                          <input type="hidden" name="id" value={p.id} />
                        </Modulo>
                      )}
                    </div>
                    {s?.verified_at && (
                      <Traduzioni
                        tabella="fact_sheet"
                        id={p.id}
                        campi={[
                          { nome: "floor", etichetta: "Piano", valore: s.floor, tipo: "riga" },
                          { nome: "heating", etichetta: "Riscaldamento", valore: s.heating, tipo: "riga" },
                          { nome: "availability", etichetta: "Disponibilità", valore: s.availability, tipo: "riga" },
                          { nome: "notes", etichetta: "Cosa sa la guida (una nota per riga)", valore: s.notes, tipo: "elenco" },
                        ]}
                      />
                    )}
                  </section>
                  {!online && (
                    <section className={sezione}>
                      <Titolo titolo="Elimina immobile" testo="Elimina l'immobile con scheda, stanze e foto. Si può solo finché non ha ricevuto contatti." />
                      <Modulo azione={eliminaImmobile} etichetta="Elimina immobile" variante="pericolo" conferma="Sì, elimina per sempre" className="flex flex-col gap-2">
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
                      titolo="Stanze"
                      testo={`${approvate} di ${stanze.length} approvate. La guida usa solo il testo delle stanze approvate: rileggilo, dopo l'approvazione lo leggono i compratori.`}
                    />
                    {stanze.map((r) => (
                      <div key={r.id} className="flex flex-col gap-3 rounded-xl border border-stone-200 p-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <h3 className="font-semibold text-stone-900">{testo(r.name)}</h3>
                          <span
                            className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${
                              r.approved_at ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-800"
                            }`}
                          >
                            {r.approved_at ? "Approvata" : "Da approvare"}
                          </span>
                          <span className="text-sm text-stone-600">
                            {foto.filter((f) => f.room_id === r.id).length} foto
                          </span>
                        </div>
                        <Modulo azione={salvaStanza} etichetta="Salva" variante="secondario" className="flex flex-col gap-3">
                          <input type="hidden" name="stanza" value={r.id} />
                          <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                            <label className={stileEtichetta}>
                              Nome
                              <input name="nome" required maxLength={60} defaultValue={testo(r.name)} className={stileCampo} />
                            </label>
                            <label className={stileEtichetta}>
                              Ordine
                              <input name="posizione" inputMode="numeric" defaultValue={r.position} className={stileCampo} />
                            </label>
                          </div>
                          <label className={stileEtichetta}>
                            Testo della stanza
                            <textarea
                              name="racconto"
                              rows={4}
                              maxLength={2000}
                              defaultValue={testo(r.story)}
                              placeholder="Cosa si vede entrando, materiali, luce, cosa resta. Solo fatti."
                              className={stileTesto}
                            />
                          </label>
                        </Modulo>
                        <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                          <Modulo azione={approvaStanza} etichetta={r.approved_at ? "Togli approvazione" : "Approva il testo"} variante={r.approved_at ? "secondario" : "primario"} className="flex flex-col gap-2">
                            <input type="hidden" name="stanza" value={r.id} />
                            <input type="hidden" name="approva" value={r.approved_at ? "no" : "si"} />
                          </Modulo>
                          <Modulo azione={eliminaStanza} etichetta="Elimina stanza" variante="pericolo" conferma="Sì, elimina" className="flex flex-col gap-2">
                            <input type="hidden" name="stanza" value={r.id} />
                          </Modulo>
                        </div>
                        {r.approved_at && (
                          <Traduzioni
                            tabella="room"
                            id={r.id}
                            campi={[
                              { nome: "name", etichetta: "Nome", valore: r.name, tipo: "riga" },
                              { nome: "story", etichetta: "Testo della stanza", valore: r.story },
                            ]}
                          />
                        )}
                      </div>
                    ))}
                    <Modulo azione={aggiungiStanza} etichetta="+ Aggiungi stanza" variante="secondario" svuota className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <input type="hidden" name="id" value={p.id} />
                      <label className={`${stileEtichetta} flex-1`}>
                        Nuova stanza
                        <input name="nome" required maxLength={60} placeholder="Cucina" className={stileCampo} />
                      </label>
                    </Modulo>
                  </section>
                  <section className={sezione}>
                    <Titolo titolo="Foto" testo="Le foto vengono ridotte prima del caricamento. La copertina apre la pagina; le foto di una stanza la accompagnano nella galleria." />
                    <CaricaFoto propertyId={p.id} stanze={stanze.map((r) => ({ id: r.id, nome: testo(r.name) }))} />
                    {foto.length > 0 && (
                      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {foto.map((f) => {
                          const src = srcFoto(f.storage_path);
                          return (
                            <li key={f.id} className="flex flex-col gap-3 rounded-xl border border-stone-200 p-3">
                              <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-stone-200">
                                {src && <Image src={src} alt={testo(f.caption)} fill unoptimized sizes="320px" className="object-cover" />}
                                {f.is_cover && (
                                  <span className="absolute top-2 left-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-stone-900">
                                    Copertina
                                  </span>
                                )}
                              </div>
                              <Modulo azione={salvaFoto} etichetta="Salva" variante="secondario" className="flex flex-col gap-2">
                                <input type="hidden" name="foto" value={f.id} />
                                <label className={stileEtichetta}>
                                  Stanza
                                  <select name="stanza" defaultValue={f.room_id ?? ""} className={stileCampo}>
                                    <option value="">Nessuna</option>
                                    {stanze.map((r) => (
                                      <option key={r.id} value={r.id}>{testo(r.name)}</option>
                                    ))}
                                  </select>
                                </label>
                                <label className={stileEtichetta}>
                                  <span>
                                    Descrizione <span className="font-normal text-stone-500">(per chi non vede la foto)</span>
                                  </span>
                                  <input name="didascalia" maxLength={200} defaultValue={testo(f.caption)} className={stileCampo} />
                                </label>
                              </Modulo>
                              <div className="flex flex-wrap gap-2">
                                {!f.is_cover && (
                                  <Modulo azione={copertinaFoto} etichetta="Usa come copertina" variante="secondario" className="flex flex-col gap-2">
                                    <input type="hidden" name="foto" value={f.id} />
                                  </Modulo>
                                )}
                                <Modulo azione={eliminaFoto} etichetta="Elimina" variante="pericolo" conferma="Sì, elimina" className="flex flex-col gap-2">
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
                      titolo="Presentazione"
                      testo="Il primo messaggio della guida, al posto della descrizione dell'annuncio. Chi apre la pagina la legge subito dopo il saluto, sempre uguale. Se cambiano la scheda o le stanze va approvata di nuovo."
                    />
                    <span
                      className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-semibold ${
                        p.overview_approved_at ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-800"
                      }`}
                    >
                      {p.overview_approved_at ? "Approvata" : presentazione ? "Da approvare" : "Da scrivere"}
                    </span>
                  </div>
                  <Modulo
                    azione={bozzaPresentazione}
                    etichetta={presentazione ? "Riscrivi la bozza con l'AI" : "Scrivi una bozza con l'AI"}
                    variante={presentazione ? "secondario" : "primario"}
                    conferma={presentazione ? "Sì, sostituisci il testo" : undefined}
                    className="flex flex-col gap-2"
                  >
                    <input type="hidden" name="id" value={p.id} />
                    <p className="text-sm text-stone-600">
                      L&apos;AI usa solo la scheda dati, le note e le stanze approvate{s ? "" : " (prima compila la scheda dati)"}. Il testo resta una bozza finché non lo approvi.
                    </p>
                  </Modulo>
                  {/* La chiave cambia con il testo: dopo una bozza dell'AI il campo mostra il testo nuovo. */}
                  <Modulo key={presentazione} azione={salvaPresentazione} etichetta="Salva" variante="secondario" className="flex flex-col gap-3">
                    <input type="hidden" name="id" value={p.id} />
                    <label className={stileEtichetta}>
                      Testo della presentazione
                      <textarea
                        name="presentazione"
                        rows={7}
                        maxLength={1500}
                        defaultValue={presentazione}
                        placeholder="Com'è fatta la casa e cosa la distingue, le stanze principali, cosa è incluso. Solo fatti, due paragrafi brevi."
                        className={stileTesto}
                      />
                    </label>
                  </Modulo>
                  {presentazione && (
                    <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                      <Modulo
                        azione={approvaPresentazione}
                        etichetta={p.overview_approved_at ? "Togli approvazione" : "Approva la presentazione"}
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
                      tabella="property"
                      id={p.id}
                      campi={[{ nome: "overview", etichetta: "Testo della presentazione", valore: p.overview, tipo: "testo" }]}
                    />
                  )}
                </section>
              ),
              domande: (
                  <section className={sezione}>
                    <Titolo
                      titolo="Domande dei compratori"
                      testo="La guida non aveva questi dati. Rispondi una volta con un fatto: da lì in poi la guida risponde da sola a chi fa la stessa domanda. La scheda non va riconfermata."
                    />
                    {aperte.length > 0 && (
                      <div className="flex flex-col gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
                        <span className="font-semibold text-orange-900">
                          {aperte.length === 1 ? "1 domanda senza risposta" : `${aperte.length} domande senza risposta`}
                        </span>
                        {aperte.map((d) => (
                          <SchedaDomanda key={d.id} d={d} />
                        ))}
                      </div>
                    )}
                    {domande.length === 0 && (
                      <p className="text-stone-600">Nessuna domanda finora: la guida ha sempre trovato la risposta.</p>
                    )}
                    {risposte.length > 0 && (
                      <details className="rounded-xl bg-stone-50 px-4 py-3" open={aperte.length === 0}>
                        <summary className="cursor-pointer text-sm font-semibold text-stone-800">
                          Già risposte ({risposte.length}): la guida le usa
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
                      titolo="Link e QR code"
                      testo={
                        online
                          ? "Da mettere su cartelli, vetrina e portali, e da mandare a chi chiede informazioni."
                          : "Puoi già preparare cartelli e QR code: il link funziona da quando l'immobile è online."
                      }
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
                    />
                  </section>
                )}
                </>
              ),
            }}
          />
        </div>
      </div>
      <p className="text-xs text-stone-500">Connesso come {agente.nome}.</p>
    </>
  );
}

export default function PaginaScheda({ params }: PageProps<"/pannello/immobili/[id]">) {
  return (
    <Suspense fallback={<p className="text-stone-500">Caricamento…</p>}>
      <Scheda params={params} />
    </Suspense>
  );
}
