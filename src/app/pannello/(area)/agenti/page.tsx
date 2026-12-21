import Link from "next/link";
import { Suspense } from "react";
import { Modulo } from "@/components/pannello/Modulo";
import { stileBottone, stileCampo, stileEtichetta } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { linkPubblico, urlSito } from "@/lib/pannello/condivisione";
import { aggiungiAgente, eliminaAgente, salvaAgente } from "./azioni";

export const metadata = { title: "Agenti" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Colori delle iniziali, scelti dal nome così restano gli stessi a ogni visita. */
const COLORI = ["bg-amber-300", "bg-teal-200", "bg-sky-200", "bg-rose-200", "bg-lime-200", "bg-violet-200"];
const colore = (nome: string) => COLORI[[...nome].reduce((t, c) => t + c.charCodeAt(0), 0) % COLORI.length];

const plurale = (n: number, uno: string, tanti: string) => (n === 1 ? `1 ${uno}` : `${n} ${tanti}`);

type Valori = { name?: string; email?: string | null; phone?: string | null; slug?: string | null; role?: string };

/** I campi di un agente. Senza `titolare` si vedono ma non si cambiano. */
function Campi({ a, titolare, esempio }: { a: Valori; titolare: boolean; esempio: (slug: string) => string }) {
  const ruolo = a.role ?? "agent";
  const scelta =
    "flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-300 bg-white p-3 has-[:checked]:border-2 has-[:checked]:border-[#0F5F5C] has-[:checked]:bg-[#E6F0EF] has-[:disabled]:cursor-default";
  return (
    <div className="flex flex-col gap-4">
      <label className={stileEtichetta}>
        Nome
        <input name="nome" required maxLength={80} defaultValue={a.name ?? ""} disabled={!titolare} className={stileCampo} />
      </label>
      <label className={stileEtichetta}>
        Email
        <input
          name="email"
          type="email"
          maxLength={254}
          defaultValue={a.email ?? ""}
          placeholder="nome@agenzia.ch"
          disabled={!titolare}
          className={stileCampo}
        />
        <span className="font-normal text-stone-600">Per entrare nel pannello e ricevere i contatti.</span>
      </label>
      <label className={stileEtichetta}>
        Telefono
        <input name="telefono" type="tel" maxLength={40} defaultValue={a.phone ?? ""} placeholder="+41 …" disabled={!titolare} className={stileCampo} />
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-stone-800">Ruolo</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className={scelta}>
            <input type="radio" name="ruolo" value="agent" defaultChecked={ruolo !== "owner"} disabled={!titolare} className="mt-1 accent-[#0F5F5C]" />
            <span className="flex flex-col">
              <strong className="text-sm text-stone-900">Agente</strong>
              <span className="text-xs text-stone-600">Gestisce immobili e contatti</span>
            </span>
          </label>
          <label className={scelta}>
            <input type="radio" name="ruolo" value="owner" defaultChecked={ruolo === "owner"} disabled={!titolare} className="mt-1 accent-[#0F5F5C]" />
            <span className="flex flex-col">
              <strong className="text-sm text-stone-900">Titolare</strong>
              <span className="text-xs text-stone-600">In più gestisce gli agenti</span>
            </span>
          </label>
        </div>
      </fieldset>
      <div className="flex flex-col gap-2 rounded-xl bg-stone-100 px-4 py-3">
        <label className={stileEtichetta}>
          <span>
            Nome nel link <span className="font-normal text-stone-600">(per presentare un immobile)</span>
          </span>
          <input
            name="slug"
            maxLength={40}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            defaultValue={a.slug ?? ""}
            placeholder="si crea dal nome"
            disabled={!titolare}
            className={stileCampo}
          />
        </label>
        <span className="text-sm break-all text-stone-700">
          Il suo link: {esempio(a.slug || "nome")}
        </span>
      </div>
    </div>
  );
}

async function Contenuto({ searchParams }: { searchParams: PageProps<"/pannello/agenti">["searchParams"] }) {
  const { a: scelto, nuovo } = await searchParams;
  const { supabase, agente } = await agenteCorrente();

  const [agenti, immobili, contatti, base] = await Promise.all([
    supabase.from("agent").select("id, name, email, phone, slug, role, auth_user_id").order("created_at"),
    supabase.from("property").select("agent_id, slug, status").order("updated_at", { ascending: false }),
    supabase.from("lead").select("agent_id, property (agent_id)").limit(5000),
    urlSito(),
  ]);
  if (agenti.error) throw agenti.error;
  if (immobili.error) throw immobili.error;
  if (contatti.error) throw contatti.error;

  // Un contatto è dell'agente che ha presentato il link, altrimenti di chi segue l'immobile.
  const nImmobili = new Map<string, number>();
  for (const p of immobili.data) if (p.agent_id) nImmobili.set(p.agent_id, (nImmobili.get(p.agent_id) ?? 0) + 1);
  const nContatti = new Map<string, number>();
  for (const c of contatti.data) {
    const chi = c.agent_id ?? c.property?.agent_id;
    if (chi) nContatti.set(chi, (nContatti.get(chi) ?? 0) + 1);
  }

  const immobileEsempio = immobili.data.find((p) => p.status === "online" && p.slug) ?? immobili.data.find((p) => p.slug);
  const esempio = (slug: string) => linkPubblico(base, immobileEsempio?.slug ?? "immobile", slug);

  // Prima il titolare, poi gli altri in ordine di nome.
  agenti.data.sort((x, y) => Number(y.role === "owner") - Number(x.role === "owner") || x.name.localeCompare(y.name, "it"));

  const invito = nuovo !== undefined && agente.titolare;
  const idScelto = typeof scelto === "string" && UUID.test(scelto) ? scelto : undefined;
  const aperto = invito ? undefined : (agenti.data.find((x) => x.id === idScelto) ?? agenti.data[0]);
  // Sul telefono una cosa alla volta: l'elenco, oppure la scheda scelta.
  const soloDettaglio = invito || (!!idScelto && aperto?.id === idScelto);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-bold tracking-tight text-stone-900">Agenti</h1>
          <p className="text-stone-600">Chi segue gli immobili e riceve i contatti. Ognuno ha il suo link per presentare un immobile.</p>
        </div>
        {agente.titolare && (
          <Link href="/pannello/agenti?nuovo" className={stileBottone()}>
            + Aggiungi un agente
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <ul
          aria-label="Agenti dell'agenzia"
          className={`min-w-0 flex-col divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white lg:flex lg:flex-[3] ${
            soloDettaglio ? "hidden" : "flex"
          }`}
        >
          {agenti.data.map((a) => {
            const attivo = a.id === aperto?.id;
            return (
              <li key={a.id}>
                <Link
                  href={`/pannello/agenti?a=${a.id}`}
                  aria-current={attivo ? "true" : undefined}
                  className="flex items-center gap-3.5 px-5 py-4 hover:bg-stone-50 lg:aria-[current=true]:bg-[#E6F0EF] lg:aria-[current=true]:shadow-[inset_3px_0_0_#0F5F5C]"
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-11 shrink-0 items-center justify-center rounded-full text-base font-bold text-stone-900 ${colore(a.name)}`}
                  >
                    {a.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-stone-900">{a.name}</span>
                      {a.role === "owner" && (
                        <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-bold text-stone-800">Titolare</span>
                      )}
                      {a.id === agente.id && <span className="text-sm text-stone-600">· sei tu</span>}
                    </span>
                    <span className="truncate text-sm text-stone-600">{a.email ?? "Nessuna email"}</span>
                  </span>
                  <span className="hidden shrink-0 flex-col items-end gap-1 text-right text-sm sm:flex">
                    <span className="text-stone-700">
                      {plurale(nImmobili.get(a.id) ?? 0, "immobile", "immobili")} · {plurale(nContatti.get(a.id) ?? 0, "contatto", "contatti")}
                    </span>
                    <span className={a.auth_user_id ? "font-semibold text-emerald-800" : "font-semibold text-amber-800"}>
                      {a.auth_user_id ? "Ha già fatto l'accesso" : a.email ? "Non è ancora entrato" : "Senza email non può entrare"}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <section
          aria-labelledby="titolo-agente"
          className={`min-w-0 flex-col gap-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 lg:flex lg:flex-[2] ${
            soloDettaglio ? "flex" : "hidden"
          }`}
        >
          <Link href="/pannello/agenti" className="-mt-1 text-sm font-semibold text-[#0F5F5C] lg:hidden">
            ← Tutti gli agenti
          </Link>
          {invito ? (
            <>
              <div className="flex flex-col gap-1">
                <h2 id="titolo-agente" className="text-xl font-bold text-stone-900">Aggiungi un agente</h2>
                <p className="text-sm text-stone-600">Riceverà i contatti degli immobili che segue o che presenta con il suo link.</p>
              </div>
              <Modulo azione={aggiungiAgente} etichetta="Aggiungi" svuota>
                <Campi a={{}} titolare esempio={esempio} />
              </Modulo>
              <p className="text-sm text-stone-600">
                Con l&apos;email può entrare nel pannello: gli basta aprire la pagina di accesso e chiedere il link.
              </p>
            </>
          ) : aperto ? (
            <>
              <div className="flex flex-col gap-1">
                <h2 id="titolo-agente" className="text-xl font-bold text-stone-900">{aperto.name}</h2>
                <p className="text-sm text-stone-600">
                  {plurale(nImmobili.get(aperto.id) ?? 0, "immobile", "immobili")} ·{" "}
                  {plurale(nContatti.get(aperto.id) ?? 0, "contatto ricevuto", "contatti ricevuti")}
                </p>
              </div>
              {agente.titolare ? (
                <>
                  {/* La chiave cambia con l'agente: i campi ripartono dai suoi valori. */}
                  <Modulo key={aperto.id} azione={salvaAgente} etichetta="Salva">
                    <input type="hidden" name="agente" value={aperto.id} />
                    <Campi a={aperto} titolare esempio={esempio} />
                  </Modulo>
                  {aperto.id !== agente.id && (
                    <div className="border-t border-stone-100 pt-4">
                      <Modulo
                        key={`togli-${aperto.id}`}
                        azione={eliminaAgente}
                        etichetta="Togli dall'agenzia"
                        variante="pericolo"
                        conferma="Sì, togli"
                        className="flex flex-col gap-2"
                      >
                        <input type="hidden" name="agente" value={aperto.id} />
                      </Modulo>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <Campi a={aperto} titolare={false} esempio={esempio} />
                  <p className="text-sm text-stone-600">Solo il titolare dell&apos;agenzia aggiunge e modifica gli agenti.</p>
                </>
              )}
            </>
          ) : null}
        </section>
      </div>
    </>
  );
}

export default function Agenti({ searchParams }: PageProps<"/pannello/agenti">) {
  return (
    <Suspense fallback={<p className="text-stone-500">Caricamento…</p>}>
      <Contenuto searchParams={searchParams} />
    </Suspense>
  );
}
