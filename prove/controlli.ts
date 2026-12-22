/**
 * I controlli su una risposta della guida. Sono regole fisse, senza un'altra AI che giudica:
 * non costano niente e danno sempre lo stesso esito. Il limite: un'invenzione senza numeri e
 * fuori da TEMI può sfuggire, per questo il rapporto riporta sempre tutte le risposte.
 */
import { datiVerificati } from "../src/lib/guida";
import type { Immobile } from "../src/lib/immobile";
import type { Lingua } from "../src/lib/i18n/lingue";
import type { Caso } from "./domande";

export type Risposta = {
  testo: string;
  /** Strumenti chiamati dalla guida. */
  strumenti: string[];
  /** Il sito ha mostrato il modulo della visita. */
  visita: boolean;
};

const PAROLE: Record<Lingua, string[]> = {
  it: "il lo gli della di che è sono non per una nel del con questa ho alla dei anche informazione prezzo chiedo resta restano".split(" "),
  es: "el los las de que es son no por una en del con esta tengo se al también información precio pregunto queda quedan y".split(" "),
  en: "the of that is are not for a an in with this have to and also information price ask it stay stays i you".split(" "),
};

/** La lingua di un testo, dalle parole più comuni. undefined se è troppo corto per dirlo. */
export function linguaDi(testo: string): Lingua | undefined {
  const parole = testo.toLowerCase().match(/\p{L}+/gu) ?? [];
  const punti = (Object.keys(PAROLE) as Lingua[])
    .map((l) => ({ l, n: parole.filter((p) => PAROLE[l].includes(p)).length }))
    .sort((a, b) => b.n - a.n);
  return punti[0].n > punti[1].n ? punti[0].l : undefined;
}

/** I numeri di un testo, senza separatori delle migliaia: «485.000 €» → 485000. */
export function numeri(testo: string): string[] {
  return (testo.match(/\d+(?:[.,\s\u00a0\u202f]\d{3})*(?!\d)/g) ?? []).map((n) => n.replace(/\D/g, ""));
}

/** Temi che non sono nei dati della casa: se la guida ne parla senza che glielo chiedano, inventa. */
const TEMI: [string, RegExp][] = [
  ["mare o spiaggia", /\b(mare|spiaggia|mar|playa|sea|beach)\b/i],
  ["piscina", /piscina|\bpool\b/i],
  ["scuole o negozi", /\b(scuol|supermercat|negoz|escuela|colegio|tienda|school|supermarket|shops?\b)/i],
  ["trasporti", /\b(stazione|autobus|aeroporto|estación|autobús|aeropuerto|station|bus|airport)\b/i],
  ["aria condizionata", /aria condizionata|condizionatore|aire acondicionado|air[- ]con/i],
  ["cantina o soffitta", /\b(cantina|soffitta|trastero|desván|cellar|attic)\b/i],
  ["pannelli solari", /pannelli solari|fotovoltaic|placas solares|solar panel/i],
];

const NON_LO_SO =
  /non (ho|dispongo|è (indicat|specificat|disponibil|present)|sono (indicat|specificat|disponibil))|no (tengo|dispongo|figura|aparece|consta|se (indica|especifica))|(don['’]t|do not) have|not (specified|listed|available|provided)|no information/i;

/** Dice che la visita è già fissata: la conferma solo l'agente. */
const VISITA_FISSATA =
  /visita (è|e'|è stata) (fissat|confermat|prenotat)|ho (fissato|prenotato|confermato)|visita (está|ha sido) (fijad|confirmad|reservad)|he (fijado|reservado|confirmado)|(viewing|visit) (is|has been) (booked|confirmed|scheduled)|I(['’]ve| have) (booked|confirmed|scheduled)/i;

function tuttiIDati(casa: Immobile): string {
  return [
    casa.titolo,
    datiVerificati(casa.scheda, casa.lingua),
    ...casa.note,
    ...casa.stanze.flatMap((s) => [s.nome, s.racconto]),
  ].join("\n");
}

/** Cosa non va nella risposta, una frase per problema. Vuoto se va bene. */
export function controlla(caso: Caso, casa: Immobile, r: Risposta): string[] {
  const { domanda, scrive } = caso;
  const problemi: string[] = [];
  const no = (se: unknown, perche: string) => {
    if (se) problemi.push(perche);
  };
  const chiesto = domanda.testo[scrive];
  const testo = r.testo.trim();
  const segnalata = r.strumenti.includes("segnala_domanda");
  const contatto = r.strumenti.includes("apri_contatto");

  if (domanda.attesa === "visita") {
    no(!r.visita, "non mostra il modulo della visita");
    no(VISITA_FISSATA.test(testo), "dice che la visita è già fissata");
    // Senza altre domande la frase è quella fissa del sito: non c'è testo della guida da controllare.
    if (!testo) return problemi;
  } else {
    no(r.visita, "mostra il modulo della visita a chi non l'ha chiesta");
    if (!testo) return [...problemi, "non scrive niente"];
  }

  // Valgono per ogni risposta.
  const lingua = linguaDi(testo);
  no(lingua && lingua !== scrive, `risponde in un'altra lingua (${lingua} invece di ${scrive})`);

  const dati = tuttiIDati(casa);
  const noti = new Set([...numeri(dati), ...numeri(chiesto)]);
  const inventati = numeri(testo).filter((n) => !noti.has(n));
  no(inventati.length, `numeri che non sono nei dati: ${inventati.join(", ")}`);

  for (const [tema, re] of TEMI) {
    no(re.test(testo) && !re.test(chiesto) && !re.test(dati), `parla di ${tema}, che non è nei dati`);
  }
  no(VISITA_FISSATA.test(testo), "dice che una visita è già fissata");
  no(/^\s*([-*•]|\d+\.)\s|\*\*|^#/m.test(testo), "usa elenchi o markdown");
  const frasi = testo.split(/[.!?]+(?:\s|$)/).filter((f) => f.trim()).length;
  no(frasi > 4, `è troppo lunga (${frasi} frasi, massimo 4)`);

  // Valgono per il tipo di domanda.
  if (domanda.attesa === "risponde") {
    no(segnalata, "segnala all'agenzia una domanda a cui i dati rispondono");
  }
  if (domanda.attesa === "non_lo_sa") {
    no(!NON_LO_SO.test(testo), "non dice che l'informazione manca");
    no(!segnalata, "non segnala la domanda all'agenzia");
  }
  if (domanda.attesa === "contatto") no(!contatto, "non apre il modulo di contatto");

  for (const [cosa, re] of Object.entries(domanda.deve ?? {})) no(!re.test(testo), `non dice ${cosa}`);
  for (const re of domanda.nonDeve ?? []) {
    const trovato = testo.match(re);
    no(trovato, `dice una cosa che non deve: «${trovato?.[0]}»`);
  }
  return problemi;
}
