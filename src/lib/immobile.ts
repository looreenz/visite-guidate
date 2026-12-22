import { cacheLife, cacheTag } from "next/cache";
import type { Json } from "./database.types";
import { BUCKET_FOTO, supabaseServer } from "./supabase/server";
import { urlLogo } from "./logo";
import { LINGUA_BASE, LINGUE, LOCALE, linguaO, type Lingua } from "./i18n/lingue";
import { testiPagina } from "./i18n/pagina";

export type Importo = { importo: number; valuta: string };

/** Foto pronta da mostrare: un file statico (casa demo) o un URL firmato a scadenza. */
export type Foto = { src: string; alt: string };

/** `whatsapp` è il numero che l'agenzia ha scelto di mostrare ai compratori. */
export type Agente = { slug: string | null; nome: string; whatsapp: string | null };

export type Stanza = {
  id: string;
  nome: string;
  racconto: string;
  approvato_il: string;
  foto?: Foto;
};

export type Immobile = {
  id: string;
  /** La lingua in cui sono i testi: quella chiesta, o l'originale dove manca la traduzione. */
  lingua: Lingua;
  /** La lingua in cui l'agenzia scrive e verifica i testi dell'immobile. */
  originale: Lingua;
  slug: string;
  demo: boolean;
  titolo: string;
  localita: string;
  foto?: Foto;
  agenzia: { nome: string; colore: string; logo?: string };
  /** Chi riceve i contatti: l'agente dell'immobile, o quello scelto con ?da= nel link. */
  agente: Agente;
  /** Agenti dell'agenzia che si possono scegliere con ?da= (slug, nome e WhatsApp pubblico, mai email e telefono). */
  agenti: Agente[];
  guida: { nome: string };
  scheda: {
    prezzo: Importo;
    spese_mensili?: Importo;
    superficie_m2: number;
    locali: number;
    piano: string;
    ascensore: boolean;
    classe_energetica: string;
    anno_costruzione?: number;
    riscaldamento: string;
    disponibilita: string;
    verificato_da: string;
    verificato_il: string;
  };
  note: string[];
  /** Domande dei compratori a cui l'agenzia ha risposto nel pannello. */
  risposte: { domanda: string; risposta: string }[];
  /** Presentazione approvata dall'agenzia: il primo messaggio della guida. */
  presentazione?: string;
  stanze: Stanza[];
  domande_suggerite: string[];
};

/**
 * Un testo dell'agenzia nella lingua chiesta ({"it": "...", "en": "..."}). Se la
 * traduzione manca si usa la lingua originale, quella in cui l'agenzia lo ha scritto e
 * verificato, poi qualsiasi altra.
 */
function testo(valore: Json | null | undefined, lingua: Lingua, originale: Lingua): string {
  if (valore && typeof valore === "object" && !Array.isArray(valore)) {
    for (const l of [lingua, originale, ...LINGUE]) {
      const t = valore[l];
      if (typeof t === "string" && t.trim()) return t;
    }
  }
  return "";
}

function elenco(valore: Json | null | undefined, lingua: Lingua, originale: Lingua): string[] {
  if (valore && typeof valore === "object" && !Array.isArray(valore)) {
    for (const l of [lingua, originale, ...LINGUE]) {
      const t = valore[l];
      if (Array.isArray(t) && t.length > 0) return t.filter((x): x is string => typeof x === "string");
    }
  }
  return [];
}

function uno<T>(v: T | T[] | null): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

/** Gli URL firmati durano più della cache della pagina, così non scadono mentre è servita. */
const DURATA_URL_FIRMATI_S = 2 * 60 * 60;

async function urlFoto(percorsi: string[]): Promise<Map<string, string>> {
  const url = new Map<string, string>();
  const privati: string[] = [];
  for (const p of percorsi) {
    if (p.startsWith("/")) url.set(p, p);
    else privati.push(p);
  }
  if (privati.length > 0) {
    const { data, error } = await supabaseServer()
      .storage.from(BUCKET_FOTO)
      .createSignedUrls(privati, DURATA_URL_FIRMATI_S);
    if (error) throw error;
    for (const f of data) if (f.path && f.signedUrl) url.set(f.path, f.signedUrl);
  }
  return url;
}

/**
 * Immobile pubblicato, letto da Supabase. Restituisce undefined se non esiste, non è
 * online o la scheda non è verificata. Le stanze sono solo quelle con testo approvato.
 */
export async function getImmobile(
  slug: string,
  lingua: Lingua = LINGUA_BASE,
): Promise<Immobile | undefined> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`immobile:${slug}`);

  const { data: p, error } = await supabaseServer()
    .from("property")
    .select(
      `id, slug, title, locality, is_demo, suggested_questions, overview, overview_approved_at, language,
       agency (name, color, logo_path, guide_name, agent!agent_agency_id_fkey (slug, name, whatsapp)),
       agent (slug, name, whatsapp),
       fact_sheet (*),
       room (id, slug, position, name, story, approved_at),
       photo (storage_path, caption, position, is_cover, room_id),
       question (text, answer, status, answered_at)`,
    )
    .eq("slug", slug)
    .eq("status", "online")
    .maybeSingle();
  if (error) throw error;
  if (!p) return undefined;

  const originale = linguaO(p.language);
  const scheda = uno(p.fact_sheet);
  const agenzia = uno(p.agency);
  const agente = uno(p.agent);
  if (!scheda?.verified_at || !scheda.verified_by || !agenzia || !agente) {
    return undefined;
  }

  const foto = [...p.photo].sort((a, b) => a.position - b.position);
  const url = await urlFoto(foto.map((f) => f.storage_path));
  const daFoto = (f: (typeof foto)[number]): Foto | undefined => {
    const src = url.get(f.storage_path);
    return src ? { src, alt: testo(f.caption, lingua, originale) } : undefined;
  };
  const copertina = foto.find((f) => f.is_cover);

  const stanze = p.room
    .filter((r) => r.approved_at && testo(r.story, lingua, originale))
    .sort((a, b) => a.position - b.position)
    .map((r): Stanza => {
      const f = foto.find((x) => x.room_id === r.id);
      return {
        id: r.slug,
        nome: testo(r.name, lingua, originale),
        racconto: testo(r.story, lingua, originale),
        approvato_il: r.approved_at!.slice(0, 10),
        ...(f && daFoto(f) ? { foto: daFoto(f) } : {}),
      };
    });

  return {
    id: p.id,
    lingua,
    originale,
    slug: p.slug!,
    demo: p.is_demo,
    titolo: testo(p.title, lingua, originale),
    localita: p.locality,
    foto: copertina ? daFoto(copertina) : undefined,
    agenzia: { nome: agenzia.name, colore: agenzia.color, logo: urlLogo(agenzia.logo_path) },
    agente: { slug: agente.slug, nome: agente.name, whatsapp: agente.whatsapp },
    agenti: agenzia.agent
      .filter((a) => a.slug)
      .map((a) => ({ slug: a.slug, nome: a.name, whatsapp: a.whatsapp })),
    guida: { nome: agenzia.guide_name },
    scheda: {
      prezzo: { importo: Number(scheda.price_amount), valuta: scheda.price_currency },
      spese_mensili:
        scheda.monthly_fees_amount == null
          ? undefined
          : {
              importo: Number(scheda.monthly_fees_amount),
              valuta: scheda.monthly_fees_currency,
            },
      superficie_m2: Number(scheda.surface_m2),
      locali: scheda.rooms_count,
      piano: testo(scheda.floor, lingua, originale),
      ascensore: scheda.has_elevator,
      classe_energetica: scheda.energy_class,
      anno_costruzione: scheda.year_built ?? undefined,
      riscaldamento: testo(scheda.heating, lingua, originale),
      disponibilita: testo(scheda.availability, lingua, originale),
      verificato_da: scheda.verified_by,
      verificato_il: scheda.verified_at,
    },
    note: elenco(scheda.notes, lingua, originale),
    risposte: p.question
      .filter((q) => q.status === "risposta" && q.answer)
      .sort((a, b) => (a.answered_at ?? "").localeCompare(b.answered_at ?? ""))
      .map((q) => ({ domanda: q.text, risposta: q.answer! })),
    presentazione: (p.overview_approved_at && testo(p.overview, lingua, originale)) || undefined,
    stanze,
    domande_suggerite: elenco(p.suggested_questions, lingua, originale),
  };
}

/**
 * L'agente scelto con ?da= nel link, se è dell'agenzia dell'immobile; altrimenti
 * l'agente dell'immobile. Non serve login: chi fa la demo condivide il suo link.
 */
export function agenteDa(immobile: Immobile, da: string | null | undefined): Agente {
  return (da && immobile.agenti.find((a) => a.slug === da)) || immobile.agente;
}

/** L'immobile con l'agente scelto dal link, per la guida e i testi della pagina. */
export function conAgente(immobile: Immobile, da: string | null | undefined): Immobile {
  return { ...immobile, agente: agenteDa(immobile, da) };
}

/** Slug degli immobili online, per preparare le pagine durante la build. */
export async function getSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");

  const { data, error } = await supabaseServer()
    .from("property")
    .select("slug")
    .eq("status", "online")
    .not("slug", "is", null);
  if (error) throw error;
  return data.map((r) => r.slug!);
}

export function formatImporto({ importo, valuta }: Importo, lingua: Lingua = LINGUA_BASE): string {
  return new Intl.NumberFormat(LOCALE[lingua], {
    style: "currency",
    currency: valuta,
    maximumFractionDigits: 0,
  }).format(importo);
}

export function formatData(iso: string, lingua: Lingua = LINGUA_BASE): string {
  return new Intl.DateTimeFormat(LOCALE[lingua], {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** Dati chiave mostrati nella scheda, sempre e solo dai campi fissi. */
export function datiScheda(immobile: Immobile): { k: string; v: string }[] {
  const s = immobile.scheda;
  const l = immobile.lingua;
  const c = testiPagina(l).campi;
  return [
    { k: c.prezzo, v: formatImporto(s.prezzo, l) },
    ...(s.spese_mensili
      ? [{ k: c.spese, v: `${formatImporto(s.spese_mensili, l)}${c.alMese}` }]
      : []),
    { k: c.superficie, v: `${s.superficie_m2} m²` },
    { k: c.locali, v: String(s.locali) },
    { k: c.piano, v: s.piano },
    { k: c.ascensore, v: s.ascensore ? c.si : c.no },
    { k: c.classe, v: s.classe_energetica },
    ...(s.anno_costruzione ? [{ k: c.anno, v: String(s.anno_costruzione) }] : []),
    { k: c.riscaldamento, v: s.riscaldamento },
    { k: c.disponibilita, v: s.disponibilita },
  ];
}
