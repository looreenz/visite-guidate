import Link from "next/link";
import { Suspense } from "react";
import { Modulo } from "@/components/pannello/Modulo";
import { stileCampo, stileEtichetta } from "@/components/pannello/stili";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { pannelloIn } from "@/lib/pannello/lingua";
import { LINGUE, NOMI_LINGUE } from "@/lib/i18n/lingue";
import { creaImmobile } from "../azioni";

export async function generateMetadata() {
  const { t } = await pannelloIn();
  return { title: t.nuovo.titolo };
}

async function ModuloNuovo() {
  const [{ supabase, agente }, { t, lingua }] = await Promise.all([agenteCorrente(), pannelloIn()]);
  const { data: agenti } = await supabase.from("agent").select("id, name").order("name");
  return (
    <Modulo azione={creaImmobile} etichetta={t.nuovo.crea} className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-white p-6">
      <label className={stileEtichetta}>
        {t.comune.titolo}
        <input name="titolo" required maxLength={120} placeholder={t.nuovo.esempioTitolo} className={stileCampo} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={stileEtichetta}>
          {t.comune.localita}
          <input name="localita" required maxLength={80} placeholder={t.nuovo.esempioLocalita} className={stileCampo} />
        </label>
        <label className={stileEtichetta}>
          <span>
            {t.comune.indirizzo} <span className="font-normal text-stone-500">{t.comune.nonMostrato}</span>
          </span>
          <input name="indirizzo" maxLength={200} className={stileCampo} />
        </label>
      </div>
      <label className={stileEtichetta}>
        {t.comune.agenteImmobile}
        <select name="agente" defaultValue={agente.id} className={stileCampo}>
          {(agenti ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      <label className={stileEtichetta}>
        {t.comune.linguaTesti}
        <select name="lingua" defaultValue={lingua} className={stileCampo}>
          {LINGUE.map((l) => (
            <option key={l} value={l}>
              {NOMI_LINGUE[l]}
            </option>
          ))}
        </select>
        <span className="font-normal text-stone-600">{t.comune.linguaTestiSpiega}</span>
      </label>
      <p className="text-sm text-stone-600">
        {t.nuovo.spiega}
      </p>
    </Modulo>
  );
}

export default async function NuovoImmobile() {
  const { t } = await pannelloIn();
  return (
    <>
      <div className="text-sm text-stone-600">
        <Link href="/pannello/immobili" className="underline">{t.menu.immobili}</Link> / {t.nuovo.briciola}
      </div>
      <h1 className="text-2xl font-bold text-stone-900">{t.nuovo.titolo}</h1>
      <Suspense fallback={<p className="text-stone-500">{t.comune.caricamento}</p>}>
        <ModuloNuovo />
      </Suspense>
    </>
  );
}
