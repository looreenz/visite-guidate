/**
 * La casa su cui si prova la guida: la casa demo, con gli stessi testi di supabase/seed.sql e
 * supabase/traduzioni-casa-demo.sql. È scritta qui, e non letta dal database, perché la prova
 * deve sapere già quali sono i dati giusti. prove/controlli.test.ts controlla che i testi
 * siano ancora quelli della casa demo.
 */
import type { Immobile, Stanza } from "../src/lib/immobile";
import type { Lingua } from "../src/lib/i18n/lingue";

type Testi = {
  titolo: string;
  piano: string;
  riscaldamento: string;
  disponibilita: string;
  note: string[];
  /** Nome e racconto, nell'ordine di STANZE. */
  stanze: [nome: string, racconto: string][];
};

const STANZE = ["ingresso", "soggiorno", "cucina", "terrazza", "camera-principale", "bagno"];

export const TESTI: Record<Lingua, Testi> = {
  it: {
    titolo: "Casa demo",
    piano: "Terra",
    riscaldamento: "Autonomo a pavimento, pompa di calore",
    disponibilita: "Subito",
    note: [
      "Le spese mensili comprendono pulizia delle parti comuni e manutenzione del giardino condominiale. Le utenze sono a parte.",
      "La cucina resta arredata, con gli elettrodomestici. I mobili del soggiorno e delle camere non restano.",
      "Posto auto coperto incluso nel prezzo, nel cortile interno.",
      "Fibra ottica già collegata.",
    ],
    stanze: [
      ["Ingresso", "Si entra in un ingresso ampio con un armadio a muro su misura. A sinistra si va verso la zona giorno, a destra verso le camere."],
      ["Soggiorno", "Il soggiorno è la stanza più luminosa della casa: le finestre guardano a sud e la porta a vetri si apre sulla terrazza. Misura circa 38 m²."],
      ["Cucina", "Cucina abitabile separata dal soggiorno, con isola centrale e finestra sul cortile. Resta arredata, con forno, piano a induzione, frigorifero e lavastoviglie."],
      ["Terrazza", "La terrazza di circa 25 m² è coperta per metà da una pergola. Si affaccia sul giardino condominiale."],
      ["Camera principale", "Camera matrimoniale con bagno privato e cabina armadio. La finestra guarda a est."],
      ["Bagno", "Il secondo bagno ha doccia a filo pavimento e finestra. È stato rifatto nel 2021."],
    ],
  },
  es: {
    titolo: "Casa de demostración",
    piano: "Baja",
    riscaldamento: "Individual por suelo radiante, bomba de calor",
    disponibilita: "Inmediata",
    note: [
      "Los gastos mensuales incluyen la limpieza de las zonas comunes y el mantenimiento del jardín comunitario. Los suministros van aparte.",
      "La cocina se queda amueblada, con los electrodomésticos. Los muebles del salón y de los dormitorios no se quedan.",
      "Plaza de garaje cubierta incluida en el precio, en el patio interior.",
      "Fibra óptica ya conectada.",
    ],
    stanze: [
      ["Entrada", "Se entra en un recibidor amplio con un armario empotrado a medida. A la izquierda se va hacia la zona de día y a la derecha hacia los dormitorios."],
      ["Salón", "El salón es la estancia más luminosa de la casa: las ventanas dan al sur y la puerta acristalada se abre a la terraza. Mide unos 38 m²."],
      ["Cocina", "Cocina con espacio para comer, separada del salón, con isla central y ventana al patio. Se queda amueblada, con horno, placa de inducción, frigorífico y lavavajillas."],
      ["Terraza", "La terraza, de unos 25 m², está cubierta en parte por una pérgola. Da al jardín comunitario."],
      ["Dormitorio principal", "Dormitorio doble con baño privado y vestidor. La ventana da al este."],
      ["Baño", "El segundo baño tiene ducha a ras de suelo y ventana. Se reformó en 2021."],
    ],
  },
  en: {
    titolo: "Demo house",
    piano: "Ground",
    riscaldamento: "Independent underfloor heating, heat pump",
    disponibilita: "Immediately",
    note: [
      "The monthly fees cover cleaning of the shared areas and upkeep of the communal garden. Utilities are extra.",
      "The kitchen stays furnished, with its appliances. The living room and bedroom furniture does not stay.",
      "Covered parking space included in the price, in the inner courtyard.",
      "Fibre broadband already connected.",
    ],
    stanze: [
      ["Entrance", "You walk into a spacious entrance hall with a made-to-measure built-in wardrobe. To the left is the living area, to the right the bedrooms."],
      ["Living room", "The living room is the brightest room in the house: the windows face south and the glass door opens onto the terrace. It measures about 38 m²."],
      ["Kitchen", "Eat-in kitchen separate from the living room, with a central island and a window onto the courtyard. It stays furnished, with oven, induction hob, fridge and dishwasher."],
      ["Terrace", "The terrace of about 25 m² is half covered by a pergola. It looks out over the communal garden."],
      ["Main bedroom", "Double bedroom with en-suite bathroom and walk-in wardrobe. The window faces east."],
      ["Bathroom", "The second bathroom has a walk-in level shower and a window. It was renovated in 2021."],
    ],
  },
};

export function casa(lingua: Lingua): Immobile {
  const t = TESTI[lingua];
  const agente = { slug: "marco", nome: "Marco", whatsapp: null };
  return {
    id: "00000000-0000-4000-8000-000000000003",
    lingua,
    originale: "it",
    slug: "casa-demo",
    demo: true,
    titolo: t.titolo,
    localita: "Altea",
    agenzia: { nome: "Altalume Immobiliare", colore: "#0F5F5C" },
    agente,
    agenti: [agente],
    guida: { nome: "Lia" },
    scheda: {
      prezzo: { importo: 485000, valuta: "EUR" },
      spese_mensili: { importo: 120, valuta: "EUR" },
      superficie_m2: 148,
      locali: 5,
      piano: t.piano,
      ascensore: false,
      classe_energetica: "C",
      anno_costruzione: 2004,
      riscaldamento: t.riscaldamento,
      disponibilita: t.disponibilita,
      verificato_da: "Marco",
      verificato_il: "2026-11-28",
    },
    note: t.note,
    risposte: [],
    stanze: t.stanze.map(
      ([nome, racconto], i): Stanza => ({ id: STANZE[i], nome, racconto, approvato_il: "2026-11-28" }),
    ),
    domande_suggerite: [],
  };
}
