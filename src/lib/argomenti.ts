/**
 * L'argomento di una domanda fatta alla guida, per il report al proprietario. Si riconosce da
 * parole chiave, senza AI: nel database va solo l'argomento, mai il testo della domanda.
 */

/** Gli argomenti salvati nel database (property_stat.kind): non cambiarli senza una migrazione. */
export const ARGOMENTI = [
  "prezzo",
  "spese",
  "spazi",
  "arredi",
  "impianti",
  "esterni",
  "zona",
  "stato",
  "tempi",
  "visita",
  "altro",
] as const;
export type Argomento = (typeof ARGOMENTI)[number];

/**
 * Inizi di parola in italiano, spagnolo e inglese, senza accenti. Vale il primo argomento che
 * corrisponde: prima quelli più precisi («spese di riscaldamento» è una domanda sulle spese,
 * «quanto è grande la terrazza» sugli esterni). Le parole intere finiscono con «$».
 */
const PAROLE: [Argomento, string[]][] = [
  ["visita", ["visitar", "visita$", "visite$", "appuntament", "vederla", "vedere la casa", "ver la casa", "verla", "cita$", "viewing", "appointment", "see the house", "see it in person"]],
  [
    "spese",
    ["spes", "al mese", "mensil", "bollett", "tasse$", "tassa$", "imposte", "imu$", "tari$", "gasto", "al mes$", "mensual", "factura", "impuesto", "ibi$", "monthly", "per month", "a month", "bills", "taxes", "council tax", "running cost", "service charge"],
  ],
  ["arredi", ["mobili$", "mobilio", "arred", "elettrodomestic", "lavatrice", "lavastoviglie", "frigo", "forno", "mueble", "amueblad", "electrodomestic", "lavadora", "lavavajillas", "nevera", "horno", "furni", "appliance", "washing machine", "dishwasher", "fridge", "oven"]],
  [
    "esterni",
    ["terrazz", "balcon", "giardin", "cortile", "pergola", "piscin", "garage", "garaje", "box auto", "posto auto", "posti auto", "posto macchina", "parchegg", "cantina", "soffitta", "terraza", "jardin", "patio", "aparcamiento", "aparcar", "parking", "trastero", "terrace", "garden", "pool", "parking", "car space", "cellar", "storage"],
  ],
  [
    "impianti",
    ["riscald", "caldaia", "pompa di calore", "condizion", "climatizz", "raffredd", "energetic", "energia", "consum", "fibra", "internet", "wifi", "wi fi", "fotovoltaic", "pannelli solari", "elettric", "idraulic", "acqua calda", "ascensor", "calefac", "caldera", "aire acondicionado", "climatiz", "placas solares", "electric", "agua caliente", "heating", "boiler", "heat pump", "air con", "aircon", "cooling", "energy", "fibre", "fiber", "broadband", "solar", "plumbing", "hot water", "lift$", "elevator"],
  ],
  [
    "zona",
    ["zona$", "quartier", "vicin", "scuol", "asil", "negoz", "supermercat", "trasport", "autobus", "bus$", "tren", "stazion", "rumor", "tranquill", "mare$", "spiagg", "lago$", "centro$", "barrio", "cerca$", "vecin", "colegi", "escuel", "tienda", "transport", "estacion", "ruid", "tranquil", "playa", "neighb", "area$", "school", "shop", "supermarket", "train", "station", "nois", "quiet", "nearby", "beach"],
  ],
  [
    "stato",
    ["ristruttur", "rifatt", "lavori", "costruit", "costruzion", "anno$", "umid", "muffa", "infiltraz", "tetto", "facciata", "infissi", "isolament", "reform", "obras", "construid", "construccion", "ano$", "humedad", "tejado", "fachada", "ventanas", "aislamiento", "renovat", "refurbish", "built", "building work", "damp", "mould", "mold", "roof", "facade", "insulation", "how old"],
  ],
  ["tempi", ["disponibil", "liber", "consegna", "trasferir", "quando si puo entrare", "rogito", "disponible", "entrega", "mudar", "escritura", "available", "availability", "move in", "vacant", "completion"]],
  ["prezzo", ["how much is it", "prezz", "cost", "quanto viene", "trattabil", "sconto", "offert", "mutuo", "anticipo", "caparra", "commission", "provvigion", "precio", "cuesta", "vale$", "negocia", "descuento", "oferta", "hipoteca", "entrada$", "comision", "price", "negotia", "discount", "offer", "mortgage", "deposit", "fee$", "fees$"]],
  [
    "spazi",
    ["grand", "metri", "mq$", "m2$", "superfici", "stanz", "local", "camer", "bagn", "cucin", "soggiorn", "salott", "ingress", "piano$", "piani$", "luminos", "esposizion", "finestr", "metros", "tamano", "habitacion", "dormitorio", "bano$", "banos$", "cocina", "salon", "planta", "orientacion", "size", "big$", "square", "sqm", "room", "bedroom", "bath", "kitchen", "floor", "bright", "window", "layout"],
  ],
];

const RICONOSCI = PAROLE.map(
  ([argomento, parole]) =>
    [argomento, new RegExp(`(?:^| )(?:${parole.map((p) => (p.endsWith("$") ? `${p.slice(0, -1)}(?= |$)` : p)).join("|")})`)] as const,
);

/** L'argomento di un messaggio in chat, o null se non è una domanda («ok», «grazie mille»). */
export function argomentoDi(messaggio: string): Argomento | null {
  const testo = messaggio
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/m²/g, "m2")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  const trovato = RICONOSCI.find(([, re]) => re.test(testo))?.[0];
  if (trovato) return trovato;
  // Senza parole note conta solo se è chiaramente una domanda.
  return messaggio.includes("?") && testo.length > 3 ? "altro" : null;
}
