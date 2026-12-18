import Link from "next/link";
import { Suspense } from "react";
import { Modulo } from "@/components/pannello/Modulo";
import { stileCampo, stileEtichetta } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { creaImmobile } from "../azioni";

export const metadata = { title: "Nuovo immobile" };

async function ModuloNuovo() {
  const { supabase, agente } = await agenteCorrente();
  const { data: agenti } = await supabase.from("agent").select("id, name").order("name");
  return (
    <Modulo azione={creaImmobile} etichetta="Crea immobile" className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6">
      <label className={stileEtichetta}>
        Titolo
        <input name="titolo" required maxLength={120} placeholder="Appartamento con terrazza" className={stileCampo} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={stileEtichetta}>
          Località
          <input name="localita" required maxLength={80} placeholder="Lugano" className={stileCampo} />
        </label>
        <label className={stileEtichetta}>
          <span>
            Indirizzo <span className="font-normal text-stone-500">(non mostrato ai compratori)</span>
          </span>
          <input name="indirizzo" maxLength={200} className={stileCampo} />
        </label>
      </div>
      <label className={stileEtichetta}>
        Agente che segue l&apos;immobile
        <select name="agente" defaultValue={agente.id} className={stileCampo}>
          {(agenti ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm text-stone-600">
        L&apos;immobile nasce in bozza. Dopo aggiungi la scheda dati, le stanze e le foto; va online quando confermi la scheda e lo pubblichi.
      </p>
    </Modulo>
  );
}

export default function NuovoImmobile() {
  return (
    <>
      <div className="text-sm text-stone-600">
        <Link href="/pannello/immobili" className="underline">Immobili</Link> / Nuovo
      </div>
      <h1 className="text-2xl font-bold text-stone-900">Nuovo immobile</h1>
      <Suspense fallback={<p className="text-stone-500">Caricamento…</p>}>
        <ModuloNuovo />
      </Suspense>
    </>
  );
}
