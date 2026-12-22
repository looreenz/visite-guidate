import type { Json } from "@/lib/database.types";
import { salvaTraduzioni, traduciOra } from "@/app/pannello/(area)/immobili/azioni";
import { pannelloIn } from "@/lib/pannello/lingua";
import { altre } from "@/lib/pannello/traduzioni";
import type { Lingua } from "@/lib/i18n/lingue";
import { Modulo } from "./Modulo";
import { stileCampo, stileEtichetta, stileTesto } from "@/components/stili";


type Campo = {
  /** Colonna del database, per esempio "story". */
  nome: string;
  etichetta: string;
  valore: Json | null | undefined;
  /** Testo lungo (textarea) o elenco, una voce per riga. */
  tipo?: "riga" | "testo" | "elenco";
};

function inLingua(valore: Json | null | undefined, l: string, elenco: boolean): string {
  if (!valore || typeof valore !== "object" || Array.isArray(valore)) return "";
  const v = valore[l];
  if (elenco) return Array.isArray(v) ? v.filter((x) => typeof x === "string").join("\n") : "";
  return typeof v === "string" ? v : "";
}

/**
 * Le traduzioni di un testo approvato nelle altre due lingue, che l'AI scrive all'approvazione.
 * Chiuse di base: si aprono per rileggerle e correggerle. Correggerle non toglie l'approvazione.
 */
export async function Traduzioni({
  tabella,
  id,
  campi,
  originale,
}: {
  tabella: "room" | "property" | "fact_sheet";
  id: string;
  campi: Campo[];
  /** La lingua originale dell'immobile: le traduzioni sono nelle altre due. */
  originale: Lingua;
}) {
  const t = (await pannelloIn()).t.traduzioni;
  const lingue = altre(originale);
  const mancanti = lingue.filter((l) => campi.some((c) => !inLingua(c.valore, l, c.tipo === "elenco")));
  return (
    <details className="rounded-controllo bg-superficie-tenue px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold text-testo-etichetta">
        {t.titolo} ({lingue.map((l) => t.lingue[l]).join(", ")}){" "}
        <span className="font-normal text-testo-tenue">
          {mancanti.length === 0
            ? t.tradotti
            : t.mancano}
        </span>
      </summary>
      {mancanti.length > 0 && (
        <Modulo azione={traduciOra} etichetta={t.traduciOra} className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="tabella" value={tabella} />
          <input type="hidden" name="id" value={id} />
        </Modulo>
      )}
      <Modulo azione={salvaTraduzioni} etichetta={t.salva} variante="secondario" className="mt-3 flex flex-col gap-4">
        <input type="hidden" name="tabella" value={tabella} />
        <input type="hidden" name="id" value={id} />
        {lingue.map((l) => (
          <fieldset key={l} className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-bold text-testo">{t.lingue[l]}</legend>
            {campi.map((c) => (
              <label key={c.nome} className={stileEtichetta}>
                {c.etichetta}
                {c.tipo === "riga" ? (
                  <input name={`${c.nome}.${l}`} defaultValue={inLingua(c.valore, l, false)} className={stileCampo} />
                ) : (
                  <textarea
                    name={`${c.nome}.${l}`}
                    rows={c.tipo === "elenco" ? 5 : 4}
                    defaultValue={inLingua(c.valore, l, c.tipo === "elenco")}
                    className={stileTesto}
                  />
                )}
              </label>
            ))}
          </fieldset>
        ))}
        <p className="text-sm text-testo-tenue">
          {t.spiega}
        </p>
      </Modulo>
    </details>
  );
}
