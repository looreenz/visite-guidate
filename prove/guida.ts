/**
 * Prova della guida con il modello vero: fa tutte le domande di domande.ts, controlla le risposte
 * e scrive il rapporto in .prova-guida/rapporto.md. Uso: `pnpm prova:guida` (opzioni nel README).
 *
 * Il credito e il limite di chiamate di AI Gateway sono gli stessi della demo online: per questo va
 * piano, si lancia a mano e non richiede una risposta già avuta se nella guida non è cambiato niente.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { MODELLO_GUIDA } from "../src/lib/guida";
import { casa } from "./casa";
import { chiedi } from "./chiedi";
import { controlla, type Risposta } from "./controlli";
import { tuttiICasi, type Caso } from "./domande";
import { Ritmo, usaModello } from "./modello";

const CARTELLA = ".prova-guida";
const RISPOSTE = `${CARTELLA}/risposte.json`;
const RAPPORTO = `${CARTELLA}/rapporto.md`;
/** Dopo tanti errori di fila il modello non risponde: inutile insistere. */
const ERRORI_DI_FILA = 3;

const { values: opzioni } = parseArgs({
  // `pnpm prova:guida -- --elenco` passa anche il «--».
  args: process.argv.slice(2).filter((a) => a !== "--"),
  options: {
    lingua: { type: "string" },
    solo: { type: "string" },
    modello: { type: "string" },
    ritmo: { type: "string", default: "3" },
    "da-capo": { type: "boolean", default: false },
    elenco: { type: "boolean", default: false },
  },
});

function esci(messaggio: string): never {
  console.error(messaggio);
  process.exit(2);
}

const alMinuto = Number(opzioni.ritmo);
if (!Number.isInteger(alMinuto) || alMinuto < 1) esci("--ritmo vuole un numero intero di chiamate al minuto.");

const casi = tuttiICasi().filter(
  (c) =>
    (!opzioni.lingua || c.scrive === opzioni.lingua) &&
    (!opzioni.solo || opzioni.solo.split(",").includes(c.domanda.id)),
);
if (!casi.length) esci("Nessuna domanda corrisponde a --lingua o --solo.");

if (opzioni.elenco) {
  for (const c of casi) console.log(`${c.nome}: ${c.domanda.testo[c.scrive]}`);
  console.log(`\n${casi.length} domande. Nessuna chiamata al modello.`);
  process.exit(0);
}
if (!process.env.AI_GATEWAY_API_KEY) esci("Manca AI_GATEWAY_API_KEY in .env.local: vedi .env.example.");

const modello = opzioni.modello ?? MODELLO_GUIDA;
const ritmo = new Ritmo(alMinuto);
usaModello(ritmo, opzioni.modello);

// Una risposta vale finché non cambiano modello, regole della guida, casa o domanda.
const codice = ["guida", "rispostaGuida", "visitaInChat"].map((f) =>
  readFileSync(new URL(`../src/lib/${f}.ts`, import.meta.url), "utf8"),
);
const chiave = (c: Caso) =>
  createHash("sha256")
    .update(JSON.stringify([modello, codice, casa(c.pagina), c.domanda.testo[c.scrive]]))
    .digest("hex");

mkdirSync(CARTELLA, { recursive: true });
let salvate: Record<string, Risposta> = {};
try {
  salvate = JSON.parse(readFileSync(RISPOSTE, "utf8"));
} catch {
  // Prima volta.
}

type Esito = { caso: Caso; risposta?: Risposta; problemi: string[]; errore?: string };

async function main() {
  // L'AI SDK stampa ogni errore per intero: qui bastano le righe scritte dal codice del sito.
  console.error = (...a: unknown[]) => {
    if (typeof a[0] === "string") console.log(`    ${a.join(" ")}`);
  };

  const esiti: Esito[] = [];
  let diFila = 0;

  console.log(`${casi.length} domande a ${modello}, al massimo ${alMinuto} chiamate al minuto.\n`);
  for (const caso of casi) {
    const immobile = casa(caso.pagina);
    const k = chiave(caso);
    try {
      let risposta = opzioni["da-capo"] ? undefined : salvate[k];
      if (!risposta) {
        // Il controllo della visita ha un tempo massimo: il posto deve essere libero prima di partire.
        await ritmo.libero();
        risposta = await chiedi(immobile, caso.domanda.testo[caso.scrive]);
        salvate[k] = risposta;
        writeFileSync(RISPOSTE, JSON.stringify(salvate, null, 2));
      }
      diFila = 0;
      const problemi = controlla(caso, immobile, risposta);
      esiti.push({ caso, risposta, problemi });
      console.log(`${problemi.length ? "✗" : "✓"} ${caso.nome}`);
      for (const p of problemi) console.log(`    ${p}`);
      if (problemi.length) console.log(`    «${risposta.testo}»`);
    } catch (e) {
      const errore = e instanceof Error ? e.message : String(e);
      esiti.push({ caso, problemi: [], errore });
      console.log(`? ${caso.nome}: il modello non ha risposto (${errore})`);
      if (++diFila >= ERRORI_DI_FILA) {
        console.log("\nTroppi errori di fila: mi fermo. Le risposte già avute restano salvate.");
        break;
      }
    }
  }

  const sbagliate = esiti.filter((e) => e.problemi.length);
  const giuste = esiti.filter((e) => e.risposta && !e.problemi.length);
  const senza = casi.length - sbagliate.length - giuste.length;
  const riassunto =
    `${giuste.length} su ${casi.length} giuste, ${sbagliate.length} da guardare` +
    (senza ? `, ${senza} senza risposta` : "") +
    `. Chiamate al modello: ${ritmo.chiamate}.`;

  const voce = ({ caso, risposta, problemi, errore }: Esito) =>
    [
      `### ${problemi.length ? "✗" : errore ? "?" : "✓"} ${caso.nome}`,
      `**Domanda:** ${caso.domanda.testo[caso.scrive]}`,
      risposta && `**Risposta:** ${risposta.testo || "(solo il modulo della visita)"}`,
      risposta?.strumenti.length && `**Strumenti:** ${risposta.strumenti.join(", ")}`,
      errore && `**Errore:** ${errore}`,
      ...problemi.map((p) => `- ${p}`),
    ]
      .filter(Boolean)
      .join("\n\n");

  writeFileSync(
    RAPPORTO,
    [
      `# Prova della guida`,
      `Modello: ${modello}. ${riassunto}`,
      ...[...sbagliate, ...esiti.filter((e) => e.errore), ...giuste].map(voce),
    ].join("\n\n") + "\n",
  );
  console.log(`\n${riassunto}\nTutte le risposte: ${RAPPORTO}`);
  process.exitCode = sbagliate.length ? 1 : senza ? 2 : 0;
}

void main();
