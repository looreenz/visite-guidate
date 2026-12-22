import { annullaVisita, confermaVisita } from "@/app/pannello/(area)/contatti/azioni";
import { IconaWhatsapp } from "@/components/BottoneWhatsapp";
import type { TestiPannello } from "@/lib/i18n/pannello";
import type { Lingua } from "@/lib/i18n/lingue";
import { giorniPossibili, giornoEOra, testoVisita, type StatoVisita } from "@/lib/visita";
import { Modulo } from "./Modulo";
import { stileBottone, stileCampo, stileEtichetta } from "@/components/stili";

const STILE: Record<StatoVisita, string> = {
  da_confermare: "bg-avviso-fondo text-avviso-su-fondo",
  confermata: "bg-successo-fondo text-successo-su-fondo",
  annullata: "bg-superficie-forte text-testo-secondario",
};

export function EtichettaVisita({ stato, t }: { stato: StatoVisita; t: TestiPannello }) {
  return (
    <span className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-bold ${STILE[stato]}`}>
      {t.visita.stati[stato]}
    </span>
  );
}

/** La visita chiesta da un contatto: l'agente la conferma, la sposta o la annulla. */
export function Visita({
  id,
  quando,
  stato,
  whatsapp,
  email,
  t,
  lingua,
}: {
  id: string;
  quando: Date;
  stato: StatoVisita;
  /** Link con la conferma già scritta nella lingua del compratore, se il recapito lo permette. */
  whatsapp: string | null;
  email: string | null;
  t: TestiPannello;
  lingua: Lingua;
}) {
  const v = t.visita;
  const { giorno, ora } = giornoEOra(quando);
  const giorni = giorniPossibili();
  return (
    <section aria-label={v.titolo} className="flex flex-col gap-4 rounded-controllo border border-bordo p-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={`font-bold text-testo ${stato === "annullata" ? "line-through" : ""}`}>
            {v.titolo}: {testoVisita(quando, lingua)}
          </h3>
          <EtichettaVisita stato={stato} t={t} />
        </div>
        <p className="text-sm text-testo-tenue">{v.spiega[stato]}</p>
      </div>

      {stato !== "annullata" && (
        <div className="flex flex-wrap gap-2">
          {stato === "confermata" && whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={stileBottone("secondario")}>
              <IconaWhatsapp />
              {v.whatsapp}
            </a>
          )}
          {stato === "confermata" && email && (
            <a href={email} className={stileBottone("secondario")}>
              {v.email}
            </a>
          )}
          <a href={`/pannello/contatti/${id}/visita`} className={stileBottone("secondario")}>
            {v.calendario}
          </a>
        </div>
      )}

      {/* La chiave cambia con l'orario salvato: i campi ripartono da quello. */}
      <Modulo
        key={`${stato}-${quando.getTime()}`}
        azione={confermaVisita}
        etichetta={stato === "confermata" ? v.sposta : v.conferma}
        variante={stato === "confermata" ? "secondario" : "primario"}
        className="flex flex-col gap-3"
      >
        <input type="hidden" name="contatto" value={id} />
        <div className="grid max-w-md grid-cols-2 gap-3">
          <label className={stileEtichetta}>
            {v.giorno}
            <input name="giorno" type="date" required min={giorni.min} max={giorni.max} defaultValue={giorno} className={`${stileCampo} min-w-0 font-normal`} />
          </label>
          <label className={stileEtichetta}>
            {v.ora}
            <input name="ora" type="time" required defaultValue={ora} className={`${stileCampo} min-w-0 font-normal`} />
          </label>
        </div>
      </Modulo>

      {stato !== "annullata" && (
        <Modulo azione={annullaVisita} etichetta={v.annulla} variante="pericolo" conferma={v.siAnnulla}>
          <input type="hidden" name="contatto" value={id} />
        </Modulo>
      )}
    </section>
  );
}
