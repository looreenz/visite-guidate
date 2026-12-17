import { Suspense } from "react";
import { Modulo } from "@/components/pannello/Modulo";
import { stileCampo, stileEtichetta } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { aggiungiAgente, eliminaAgente, salvaAgente } from "./azioni";

export const metadata = { title: "Agenti" };

type Valori = { name?: string; email?: string | null; phone?: string | null; slug?: string | null; role?: string };

function Campi({ a, titolare }: { a: Valori; titolare: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <label className={stileEtichetta}>
        Nome
        <input name="nome" required maxLength={80} defaultValue={a.name ?? ""} disabled={!titolare} className={stileCampo} />
      </label>
      <label className={`${stileEtichetta} lg:col-span-2`}>
        <span>
          Email <span className="font-normal text-stone-500">(per entrare e ricevere i contatti)</span>
        </span>
        <input name="email" type="email" maxLength={254} defaultValue={a.email ?? ""} disabled={!titolare} className={stileCampo} />
      </label>
      <label className={stileEtichetta}>
        Telefono
        <input name="telefono" type="tel" maxLength={40} defaultValue={a.phone ?? ""} disabled={!titolare} className={stileCampo} />
      </label>
      <label className={stileEtichetta}>
        Ruolo
        <select name="ruolo" defaultValue={a.role ?? "agent"} disabled={!titolare} className={stileCampo}>
          <option value="agent">Agente</option>
          <option value="owner">Titolare</option>
        </select>
      </label>
      <label className={`${stileEtichetta} sm:col-span-2`}>
        <span>
          Nome nel link <span className="font-normal text-stone-500">(/i/immobile?da=…)</span>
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
    </div>
  );
}

async function Elenco() {
  const { supabase, agente } = await agenteCorrente();
  const { data: agenti, error } = await supabase
    .from("agent")
    .select("id, name, email, phone, slug, role, auth_user_id")
    .order("created_at");
  if (error) throw error;

  return (
    <>
      {!agente.titolare && (
        <p className="rounded-xl bg-stone-200/60 px-4 py-3 text-sm text-stone-700">
          Solo il titolare dell&apos;agenzia aggiunge e modifica gli agenti.
        </p>
      )}
      <ul className="flex flex-col gap-4">
        {agenti.map((a) => (
          <li key={a.id} className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-semibold text-stone-900">{a.name}</h2>
              {a.role === "owner" && (
                <span className="inline-flex h-6 items-center rounded-full bg-stone-200 px-2.5 text-xs font-semibold text-stone-800">Titolare</span>
              )}
              <span className="text-sm text-stone-600">{a.auth_user_id ? "Ha già fatto l'accesso" : "Non ha ancora fatto l'accesso"}</span>
              {a.id === agente.id && <span className="text-sm text-stone-600">· Sei tu</span>}
            </div>
            {agente.titolare ? (
              <>
                <Modulo azione={salvaAgente} etichetta="Salva" variante="secondario" className="flex flex-col gap-3">
                  <input type="hidden" name="agente" value={a.id} />
                  <Campi a={a} titolare />
                </Modulo>
                {a.id !== agente.id && (
                  <Modulo azione={eliminaAgente} etichetta="Togli dall'agenzia" variante="pericolo" conferma="Sì, togli" className="flex flex-col gap-2">
                    <input type="hidden" name="agente" value={a.id} />
                  </Modulo>
                )}
              </>
            ) : (
              <Campi a={a} titolare={false} />
            )}
          </li>
        ))}
      </ul>
      {agente.titolare && (
        <section className="flex flex-col gap-4 rounded-2xl border border-dashed border-stone-400 bg-white p-5">
          <h2 className="font-semibold text-stone-900">Aggiungi un agente</h2>
          <Modulo azione={aggiungiAgente} etichetta="Aggiungi" svuota className="flex flex-col gap-3">
            <Campi a={{}} titolare />
          </Modulo>
          <p className="text-sm text-stone-600">
            Con l&apos;email può entrare nel pannello: gli basta aprire la pagina di accesso e chiedere il link.
          </p>
        </section>
      )}
    </>
  );
}

export default function Agenti() {
  return (
    <>
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Agenti</h1>
        <p className="text-stone-600">
          Chi segue gli immobili e riceve i contatti. Ognuno ha il suo link per presentare un immobile.
        </p>
      </div>
      <Suspense fallback={<p className="text-stone-500">Caricamento…</p>}>
        <Elenco />
      </Suspense>
    </>
  );
}
