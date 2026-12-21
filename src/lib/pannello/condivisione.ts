import "server-only";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { testo } from "@/lib/pannello/testi";
import type { Lingua } from "@/lib/i18n/lingue";

/**
 * Indirizzo del sito da mettere nei link e nei QR code. I cartelli stampati restano in giro
 * per mesi, quindi punta sempre al sito di produzione, anche da un'anteprima:
 * SITO_URL se c'è (dominio proprio), altrimenti il dominio di produzione che Vercel passa
 * da solo, altrimenti (in locale) l'indirizzo da cui arriva la richiesta.
 */
export async function urlSito(): Promise<string> {
  const proprio = process.env.SITO_URL?.trim();
  if (proprio) return proprio.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocollo = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocollo}://${host}`;
}

/**
 * Link pubblico dell'immobile. Per l'agente che segue l'immobile il link resta corto (senza
 * ?da=): i contatti vanno già a lui o lei, e un link corto fa un QR più facile da leggere.
 */
export function linkPubblico(base: string, slug: string, da?: string | null, stanza?: string): string {
  return `${base}/i/${slug}${stanza ? `/${stanza}` : ""}${da ? `?da=${encodeURIComponent(da)}` : ""}`;
}

export type AgenteLink = { id: string; nome: string; slug: string | null };

/**
 * Immobile, agenti dell'agenzia e link pubblico per l'agente scelto, letti con la sessione
 * dell'utente (le regole RLS limitano tutto alla sua agenzia). null se l'immobile non c'è
 * o non ha ancora un indirizzo; un ?da= sconosciuto torna all'agente dell'immobile.
 */
export async function datiCondivisione(id: string, da: string | null, lingua: Lingua) {
  const { supabase, agente } = await agenteCorrente();
  const [{ data: p, error }, { data: agenti, error: errAgenti }] = await Promise.all([
    supabase
      .from("property")
      .select("id, slug, title, locality, status, agent_id, room (slug, name, position, approved_at)")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("agent").select("id, name, slug").order("name"),
  ]);
  if (error) throw error;
  if (errAgenti) throw errAgenti;
  if (!p?.slug) return null;

  const elenco: AgenteLink[] = (agenti ?? []).map((a) => ({ id: a.id, nome: a.name, slug: a.slug }));
  const delImmobile = elenco.find((a) => a.id === p.agent_id);
  const scelto = (da && elenco.find((a) => a.slug === da)) || delImmobile;
  const parametro = scelto && scelto.id !== p.agent_id ? scelto.slug : null;
  const base = await urlSito();
  const link = linkPubblico(base, p.slug, parametro);
  // Solo le stanze approvate hanno una pagina pubblica, quindi un cartello.
  const stanze = [...p.room]
    .filter((r) => r.approved_at)
    .sort((a, b) => a.position - b.position)
    .map((r) => ({ nome: testo(r.name, lingua), link: linkPubblico(base, p.slug!, parametro, r.slug) }));

  return {
    agenzia: agente.agenzia,
    logo: agente.logo,
    titolo: testo(p.title, lingua),
    localita: p.locality,
    slug: p.slug,
    online: p.status === "online",
    agente: scelto?.nome ?? agente.nome,
    link,
    stanze,
  };
}

/** Correzione M: regge un cartello un po' sporco o piegato senza rendere il codice troppo fitto. */
const OPZIONI = { errorCorrectionLevel: "M", margin: 4, color: { dark: "#000000", light: "#ffffff" } } as const;

export function qrSvg(link: string): Promise<string> {
  return QRCode.toString(link, { ...OPZIONI, type: "svg" });
}

/** PNG grande: stampato a 10 cm resta sopra i 300 dpi. */
export function qrPng(link: string): Promise<Buffer> {
  return QRCode.toBuffer(link, { ...OPZIONI, type: "png", width: 1200 });
}
