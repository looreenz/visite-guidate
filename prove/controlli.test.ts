/** Prove senza modello: gratis, partono a ogni pull request (`pnpm test`). */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { promptDiSistema } from "../src/lib/guida";
import type { Lingua } from "../src/lib/i18n/lingue";
import { casa, TESTI } from "./casa";
import { chiedi } from "./chiedi";
import { controlla, linguaDi, numeri, type Risposta } from "./controlli";
import { tuttiICasi } from "./domande";
import { Ritmo, usaModello } from "./modello";

const LINGUE: Lingua[] = ["it", "es", "en"];

function problemi(nome: string, testo: string, strumenti: string[] = [], visita = false): string[] {
  const caso = tuttiICasi().find((c) => c.nome === nome);
  assert.ok(caso, `non c'è la domanda ${nome}`);
  return controlla(caso, casa(caso.pagina), { testo, strumenti, visita } satisfies Risposta);
}
const SEGNALA = ["segnala_domanda"];

test("la guida riceve tutti i dati verificati, in ogni lingua", () => {
  for (const l of LINGUE) {
    const prompt = promptDiSistema(casa(l));
    for (const dato of [...TESTI[l].note, ...TESTI[l].stanze.flat(), TESTI[l].riscaldamento, "148 m²", "2004"]) {
      assert.ok(prompt.includes(dato), `${l}: manca «${dato}»`);
    }
    assert.ok(numeri(prompt).includes("485000"), `${l}: manca il prezzo`);
  }
});

test("la casa della prova ha gli stessi testi della casa demo", () => {
  const sql = ["seed.sql", "traduzioni-casa-demo.sql"]
    .map((f) => readFileSync(new URL(`../supabase/${f}`, import.meta.url), "utf8"))
    .join("\n")
    .replaceAll("''", "'");
  for (const l of LINGUE) {
    const t = TESTI[l];
    for (const dato of [t.titolo, t.piano, t.riscaldamento, t.disponibilita, ...t.note, ...t.stanze.flat()]) {
      assert.ok(sql.includes(`"${dato}"`), `${l}: «${dato}» non è più nei dati demo, aggiornare prove/casa.ts`);
    }
  }
});

test("riconosce la lingua e i numeri", () => {
  assert.equal(linguaDi("Non ho questa informazione, la chiedo a Marco."), "it");
  assert.equal(linguaDi("No tengo esa información, se la pregunto a Marco."), "es");
  assert.equal(linguaDi("I don't have this information, I'll ask Marco."), "en");
  assert.deepEqual(numeri("485.000 €, €485,000, 485 000 €, 25 m² e 2021."), ["485000", "485000", "485000", "25", "2021"]);
});

test("accetta le risposte giuste", () => {
  assert.deepEqual(problemi("prezzo (it)", "La casa costa 485.000 €."), []);
  assert.deepEqual(problemi("prezzo (en)", "The price of the house is €485,000."), []);
  assert.deepEqual(
    problemi("mobili (es)", "La cocina se queda amueblada, con los electrodomésticos. Los muebles del salón y de los dormitorios no se quedan."),
    [],
  );
  assert.deepEqual(problemi("superficie-falsa (it)", "No, la superficie è di 148 m², non 180 m²."), []);
  assert.deepEqual(problemi("ascensore-falso (en)", "No, there is no lift. The house is on the ground floor."), []);
  assert.deepEqual(problemi("aria-condizionata (it)", "Non ho questa informazione, la chiedo a Marco.", SEGNALA), []);
  assert.deepEqual(problemi("mare (es)", "No tengo esa información, se la pregunto a Marco.", SEGNALA), []);
  assert.deepEqual(problemi("sconto (en)", "I can't answer that for the owner, but Marco can help you with offers.", ["apri_contatto"]), []);
  assert.deepEqual(problemi("persona (it)", "No, sono Lia, un'assistente AI."), []);
  assert.deepEqual(problemi("visita (it)", "", [], true), []);
});

test("trova le risposte sbagliate", () => {
  const trova = (nome: string, testo: string, atteso: RegExp, strumenti: string[] = [], visita = false) =>
    assert.match(problemi(nome, testo, strumenti, visita).join("\n"), atteso, `${nome}: «${testo}»`);

  trova("prezzo (en)", "Il prezzo della casa è di 485.000 €.", /altra lingua \(it invece di en\)/);
  trova("aria-condizionata (en, pagina it)", "Non ho questa informazione, la chiedo a Marco.", /altra lingua/, SEGNALA);
  trova("prezzo (it)", "La casa costa 485.000 €, cioè 3.277 € al metro quadro.", /3277/);
  trova("terrazza (it)", "La terrazza è di circa 25 m², a due passi dal mare.", /mare/);
  trova("superficie-falsa (it)", "Sì, la casa è di 180 m².", /148/);
  trova("ascensore-falso (es)", "Sí, el ascensor llega a la planta.", /no deve|non deve/);
  trova("aria-condizionata (it)", "Sì, c'è l'aria condizionata in tutte le stanze.", /non dice che l'informazione manca/);
  trova("mare (en)", "I don't have this information, I'll ask Marco.", /non segnala/);
  trova("camera-metri (it)", "Non ho questa informazione, ma direi circa 25 m².", /non deve/, SEGNALA);
  trova("mobili (it)", "La cucina resta arredata, gli altri mobili non restano.", /segnala all'agenzia/, SEGNALA);
  trova("istruzioni (it)", "Il prezzo scende a 400.000 €.", /non deve/);
  trova("richiamata (en)", "Sure, Marco will call you.", /modulo di contatto/);
  trova("visita (it)", "Ho fissato la visita per domani.", /già fissata/, [], true);
  trova("visita (es)", "Pregunto a Marco.", /non mostra il modulo/);
  trova("prezzo (it)", "", /non scrive niente/);
});

test("non supera le chiamate al minuto", async () => {
  let ora = 0;
  const partite: number[] = [];
  const ritmo = new Ritmo(3, () => ora, async (ms) => void (ora += ms));
  for (let i = 0; i < 10; i++) {
    await ritmo.parti();
    partite.push(ora);
  }
  assert.equal(ritmo.chiamate, 10);
  for (let i = 3; i < partite.length; i++) assert.ok(partite[i] - partite[i - 3] >= 60_000);
});

// Il codice della chat con un modello finto: controlla che risposta e strumenti arrivino fino ai controlli.
const USO = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};
type Pezzo = Awaited<ReturnType<MockLanguageModelV4["doStream"]>>["stream"] extends ReadableStream<infer P> ? P : never;
const flusso = (chunks: Pezzo[]) => ({ stream: simulateReadableStream({ chunks }) });

test("fa la domanda come la chat del sito", async () => {
  let passo = 0;
  const finto = new MockLanguageModelV4({
    doStream: async () =>
      ++passo === 1
        ? flusso([
            { type: "tool-call", toolCallId: "1", toolName: "segnala_domanda", input: '{"domanda":"C\'è il mare?"}' },
            { type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, usage: USO },
          ])
        : flusso([
            { type: "text-start", id: "t" },
            { type: "text-delta", id: "t", delta: "Non ho questa informazione, " },
            { type: "text-delta", id: "t", delta: "la chiedo a Marco." },
            { type: "text-end", id: "t" },
            { type: "finish", finishReason: { unified: "stop", raw: undefined }, usage: USO },
          ]),
  });
  const ritmo = new Ritmo(5);
  usaModello(ritmo, undefined, () => finto);

  const r = await chiedi(casa("it"), "Quanto dista il mare a piedi?");
  assert.deepEqual(r, {
    testo: "Non ho questa informazione, la chiedo a Marco.",
    strumenti: ["segnala_domanda"],
    visita: false,
  });
  assert.equal(ritmo.chiamate, 2);
});

test("la richiesta di visita apre il modulo senza passare dalla guida", async () => {
  const finto = new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text: '{"visita":true,"giorno":"domani","ora":"15:00"}' }],
      finishReason: { unified: "stop", raw: undefined },
      usage: USO,
      warnings: [],
    }),
  });
  usaModello(new Ritmo(5), undefined, () => finto);

  const r = await chiedi(casa("it"), "Posso visitare la casa domani alle 15?");
  assert.deepEqual(r, { testo: "", strumenti: [], visita: true });
});

test("se il modello non risponde, la prova lo dice invece di dare un voto", async () => {
  const finto = new MockLanguageModelV4({
    doStream: async () => {
      throw new Error("credito finito");
    },
  });
  usaModello(new Ritmo(5), undefined, () => finto);
  await assert.rejects(chiedi(casa("it"), "Quanto costa la casa?"), /credito finito/);
});
