import type { Json } from "@/lib/database.types";
import { salvaTraduzioni, traduciOra } from "@/app/pannello/(area)/immobili/azioni";
import { Modulo } from "./Modulo";
import { stileCampo, stileEtichetta, stileTesto } from "./stili";

const LINGUE = [
  { l: "es", nome: "Spagnolo" },
  { l: "en", nome: "Inglese" },
] as const;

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
 * Le traduzioni in spagnolo e inglese di un testo approvato, che l'AI scrive all'approvazione.
 * Chiuse di base: si aprono per rileggerle e correggerle. Correggerle non toglie l'approvazione.
 */
export function Traduzioni({
  tabella,
  id,
  campi,
}: {
  tabella: "room" | "property" | "fact_sheet";
  id: string;
  campi: Campo[];
}) {
  const mancanti = LINGUE.filter(({ l }) => campi.some((c) => !inLingua(c.valore, l, c.tipo === "elenco")));
  return (
    <details className="rounded-xl bg-stone-50 px-4 py-3">
      <summary className="cursor-pointer text-sm font-semibold text-stone-800">
        Spagnolo e inglese{" "}
        <span className="font-normal text-stone-600">
          {mancanti.length === 0
            ? "· tradotti con l'AI, puoi correggerli"
            : "· mancano: chi visita in quelle lingue vede l'italiano"}
        </span>
      </summary>
      {mancanti.length > 0 && (
        <Modulo azione={traduciOra} etichetta="Traduci ora con l'AI" className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="tabella" value={tabella} />
          <input type="hidden" name="id" value={id} />
        </Modulo>
      )}
      <Modulo azione={salvaTraduzioni} etichetta="Salva le traduzioni" variante="secondario" className="mt-3 flex flex-col gap-4">
        <input type="hidden" name="tabella" value={tabella} />
        <input type="hidden" name="id" value={id} />
        {LINGUE.map(({ l, nome }) => (
          <fieldset key={l} className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-bold text-stone-900">{nome}</legend>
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
        <p className="text-sm text-stone-600">
          Un campo vuoto mostra l&apos;italiano. Se cambi il testo italiano, le traduzioni si rifanno alla prossima approvazione.
        </p>
      </Modulo>
    </details>
  );
}
