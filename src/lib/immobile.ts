import casaDemo from "../../data/immobili/casa-demo.json";

export type Importo = { importo: number; valuta: string };

/** Foto servita da /public. Per la casa demo sono immagini generate con l'AI. */
export type Foto = { src: string; alt: string };

export type Stanza = {
  id: string;
  nome: string;
  racconto: string;
  approvato_il: string;
  foto?: Foto;
};

export type Immobile = {
  slug: string;
  demo: boolean;
  titolo: string;
  localita: string;
  foto?: Foto;
  agenzia: { nome: string; colore: string };
  agente: { nome: string };
  guida: { nome: string };
  scheda: {
    prezzo: Importo;
    spese_mensili: Importo;
    superficie_m2: number;
    locali: number;
    piano: string;
    ascensore: boolean;
    classe_energetica: string;
    anno_costruzione: number;
    riscaldamento: string;
    disponibilita: string;
    verificato_da: string;
    verificato_il: string;
  };
  note: string[];
  stanze: Stanza[];
  domande_suggerite: string[];
};

// Per ora gli immobili stanno in file JSON. Supabase arriverà con agenzie e contatti.
const immobili: Record<string, Immobile> = {
  [casaDemo.slug]: casaDemo,
};

export function getImmobile(slug: string): Immobile | undefined {
  return immobili[slug];
}

export function getSlugs(): string[] {
  return Object.keys(immobili);
}

export function formatImporto({ importo, valuta }: Importo): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: valuta,
    maximumFractionDigits: 0,
  }).format(importo);
}

export function formatData(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** Dati chiave mostrati nella scheda, sempre e solo dai campi fissi. */
export function datiScheda(immobile: Immobile): { k: string; v: string }[] {
  const s = immobile.scheda;
  return [
    { k: "Prezzo", v: formatImporto(s.prezzo) },
    { k: "Spese", v: `${formatImporto(s.spese_mensili)}/mese` },
    { k: "Superficie", v: `${s.superficie_m2} m²` },
    { k: "Locali", v: String(s.locali) },
    { k: "Piano", v: s.piano },
    { k: "Ascensore", v: s.ascensore ? "Sì" : "No" },
    { k: "Classe energetica", v: s.classe_energetica },
    { k: "Anno", v: String(s.anno_costruzione) },
    { k: "Riscaldamento", v: s.riscaldamento },
    { k: "Disponibilità", v: s.disponibilita },
  ];
}
