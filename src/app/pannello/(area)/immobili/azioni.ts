"use server";

import { generateText } from "ai";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { campo, errore, fatto, type Esito } from "@/lib/pannello/esito";
import { pannelloIn } from "@/lib/pannello/lingua";
import {
  FORMATO_SLUG,
  conElenco,
  conTesto,
  elenco,
  testo,
  numero,
  righe,
  slugDa,
  uno,
} from "@/lib/pannello/testi";
import { BUCKET_FOTO } from "@/lib/supabase/server";
import type { Json } from "@/lib/database.types";
import { altre, conTraduzioni, traduci } from "@/lib/pannello/traduzioni";
import { LINGUE, type Lingua } from "@/lib/i18n/lingue";
import { MODELLO_GUIDA, OPZIONI_GATEWAY_UE, promptPresentazione } from "@/lib/guida";

type Client = Awaited<ReturnType<typeof agenteCorrente>>["supabase"];

/** Codice di Postgres per un valore unico già usato. */
const GIA_USATO = "23505";

/** Data di oggi in Svizzera, per la verifica della scheda. */
function oggi(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
}

/** Svuota la cache della pagina pubblica dell'immobile, così le modifiche si vedono subito. */
async function aggiornaPagina(supabase: Client, propertyId: string) {
  const { data } = await supabase.from("property").select("slug").eq("id", propertyId).maybeSingle();
  if (data?.slug) updateTag(`immobile:${data.slug}`);
}

async function slugLibero(supabase: Client, base: string, tabella: "property"): Promise<string> {
  for (let i = 1; i < 50; i++) {
    const s = i === 1 ? base : `${base}-${i}`;
    const { count } = await supabase
      .from(tabella)
      .select("id", { count: "exact", head: true })
      .eq("slug", s);
    if (!count) return s;
  }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

/** Vero se al valore per lingua manca la traduzione in una delle altre due lingue. */
function senzaTraduzioni(valore: Json | null | undefined, lingua: Lingua): boolean {
  if (!valore || typeof valore !== "object" || Array.isArray(valore)) return true;
  return altre(lingua).some((l) => valore[l] === undefined);
}

function linguaValida(v: string): Lingua | null {
  return (LINGUE as readonly string[]).includes(v) ? (v as Lingua) : null;
}

/** La lingua originale dell'immobile: quella in cui l'agenzia scrive i testi. */
async function linguaDi(supabase: Client, propertyId: string): Promise<Lingua> {
  const { data } = await supabase.from("property").select("language").eq("id", propertyId).maybeSingle();
  return linguaValida(data?.language ?? "") ?? "it";
}


// --- Immobile ---------------------------------------------------------------------------

export async function creaImmobile(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const { t: tp, lingua: linguaPannello } = await pannelloIn();
  const m = tp.azioni;
  const titolo = campo(fd, "titolo");
  const localita = campo(fd, "localita");
  const lingua = linguaValida(campo(fd, "lingua")) ?? linguaPannello;
  const agenteId = campo(fd, "agente") || agente.id;
  if (!titolo) return errore(m.scriviTitolo);
  if (!localita) return errore(m.scriviLocalita);
  if (titolo.length > 120 || localita.length > 80) return errore(m.troppoLunghi);

  // Lo slug pubblico non è visibile qui da un'altra agenzia (RLS): l'indice unico decide.
  const base = slugDa(titolo, localita) || "immobile";
  let slug = await slugLibero(supabase, base, "property");
  let id: string | undefined;
  for (let tentativo = 0; tentativo < 5 && !id; tentativo++) {
    const { data, error } = await supabase
      .from("property")
      .insert({
        agency_id: agente.agenziaId,
        agent_id: agenteId,
        slug,
        title: { [lingua]: titolo },
        language: lingua,
        locality: localita,
        address: campo(fd, "indirizzo") || null,
      })
      .select("id")
      .single();
    if (error?.code === GIA_USATO) {
      slug = `${base}-${crypto.randomUUID().slice(0, 4)}`;
      continue;
    }
    if (error) {
      console.error("[pannello] nuovo immobile:", error.message);
      return errore(m.nonCreato);
    }
    id = data.id;
  }
  if (!id) return errore(m.nonCreato);
  redirect(`/pannello/immobili/${id}`);
}

export async function salvaImmobile(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const c = tp.comune;
  const id = campo(fd, "id");
  const titolo = campo(fd, "titolo");
  const localita = campo(fd, "localita");
  if (!titolo || !localita) return errore(m.titoloLocalita);

  const { data: prima, error: e1 } = await supabase
    .from("property")
    .select("slug, status, title, suggested_questions, language")
    .eq("id", id)
    .single();
  if (e1) return errore(m.immobileNonTrovato);
  // La lingua originale si può cambiare: da lì in poi i testi si scrivono in quella lingua.
  const lingua = linguaValida(campo(fd, "lingua")) ?? linguaValida(prima.language) ?? "it";

  let slug = prima.slug;
  const nuovoSlug = campo(fd, "slug");
  if (fd.has("slug") && nuovoSlug !== prima.slug) {
    if (prima.status === "online") {
      return errore(m.slugOnline);
    }
    if (!FORMATO_SLUG.test(nuovoSlug) || nuovoSlug.length > 60) {
      return errore(m.slugFormato);
    }
    slug = nuovoSlug;
  }

  // Titolo e domande suggerite li vede il compratore: si traducono quando cambiano.
  const domande = righe(campo(fd, "domande")).slice(0, 5);
  let title = conTesto(prima.title, titolo, lingua);
  let suggested_questions = conElenco(prima.suggested_questions, domande, lingua);
  let tradotto = true;
  if (senzaTraduzioni(title, lingua) || (domande.length > 0 && senzaTraduzioni(suggested_questions, lingua))) {
    const t = await traduci({ titolo, domande }, lingua);
    tradotto = !!t;
    if (t) {
      title = conTraduzioni(titolo, t, "titolo", lingua);
      suggested_questions = conTraduzioni(domande, t, "domande", lingua);
    }
  }

  const { error } = await supabase
    .from("property")
    .update({
      title,
      locality: localita,
      address: campo(fd, "indirizzo") || null,
      agent_id: campo(fd, "agente"),
      slug,
      suggested_questions,
      language: lingua,
    })
    .eq("id", id);
  if (error?.code === GIA_USATO) return errore(m.slugUsato);
  if (error) {
    console.error("[pannello] salva immobile:", error.message);
    return errore(m.nonSalvato);
  }
  if (prima.slug) updateTag(`immobile:${prima.slug}`);
  if (slug && slug !== prima.slug) updateTag(`immobile:${slug}`);
  refresh();
  return tradotto ? fatto(c.salvato) : fatto(`${m.salvatoPunto}${m.senzaTraduzioneRisalva}`);
}

export async function cambiaStato(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const c = tp.comune;
  const id = campo(fd, "id");
  const stato = campo(fd, "stato");
  if (stato !== "online" && stato !== "draft" && stato !== "sold") return errore(m.statoNonValido);

  if (stato === "online") {
    const { data } = await supabase
      .from("property")
      .select("slug, fact_sheet (verified_at)")
      .eq("id", id)
      .single();
    if (!data?.slug) return errore(m.mancaSlug);
    if (!uno(data.fact_sheet)?.verified_at) {
      return errore(m.primaConferma);
    }
  }
  const { error } = await supabase.from("property").update({ status: stato }).eq("id", id);
  if (error) return errore(m.nonSalvato);
  await aggiornaPagina(supabase, id);
  refresh();
  return fatto(stato === "online" ? m.pubblicato : c.salvato);
}

export async function eliminaImmobile(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "id");
  const { data } = await supabase
    .from("property")
    .select("status, photo (storage_path), lead (count)")
    .eq("id", id)
    .single();
  if (!data) return errore(m.immobileNonTrovato);
  if (data.status === "online") return errore(m.primaTogliOnline);
  if ((data.lead[0]?.count ?? 0) > 0) {
    return errore(m.haContatti);
  }

  const file = data.photo.map((f) => f.storage_path).filter((p) => !p.startsWith("/"));
  if (file.length > 0) await supabase.storage.from(BUCKET_FOTO).remove(file);
  const { error } = await supabase.from("property").delete().eq("id", id);
  if (error) return errore(m.nonEliminato);
  redirect("/pannello/immobili");
}

// --- Scheda dati ------------------------------------------------------------------------

export async function salvaScheda(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "id");

  const prezzo = numero(campo(fd, "prezzo"));
  const spese = campo(fd, "spese") ? numero(campo(fd, "spese")) : null;
  const superficie = numero(campo(fd, "superficie"));
  const locali = numero(campo(fd, "locali"));
  const anno = campo(fd, "anno") ? numero(campo(fd, "anno")) : null;
  const valuta = campo(fd, "valuta") === "EUR" ? "EUR" : "CHF";
  const testi = {
    piano: campo(fd, "piano"),
    classe: campo(fd, "classe"),
    riscaldamento: campo(fd, "riscaldamento"),
    disponibilita: campo(fd, "disponibilita"),
  };
  const ascensore = campo(fd, "ascensore");

  if (prezzo === null) return errore(m.prezzo);
  if (campo(fd, "spese") && spese === null) return errore(m.spese);
  if (!superficie) return errore(m.superficie);
  if (!locali || !Number.isInteger(locali)) return errore(m.locali);
  if (campo(fd, "anno") && (anno === null || anno < 1000 || anno > 2100)) {
    return errore(m.anno);
  }
  if (!testi.piano || !testi.classe || !testi.riscaldamento || !testi.disponibilita) {
    return errore(m.compilaTutto);
  }
  if (ascensore !== "si" && ascensore !== "no") return errore(m.ascensore);

  const { data: prima } = await supabase
    .from("fact_sheet")
    .select("floor, heating, availability, notes")
    .eq("property_id", id)
    .maybeSingle();
  const lingua = await linguaDi(supabase, id);

  const { error } = await supabase.from("fact_sheet").upsert(
    {
      property_id: id,
      agency_id: agente.agenziaId,
      price_amount: prezzo,
      price_currency: valuta,
      monthly_fees_amount: spese,
      monthly_fees_currency: valuta,
      surface_m2: superficie,
      rooms_count: locali,
      floor: conTesto(prima?.floor, testi.piano, lingua),
      has_elevator: ascensore === "si",
      energy_class: testi.classe.slice(0, 10),
      year_built: anno,
      heating: conTesto(prima?.heating, testi.riscaldamento, lingua),
      availability: conTesto(prima?.availability, testi.disponibilita, lingua),
      notes: conElenco(prima?.notes, righe(campo(fd, "note")), lingua),
    },
    { onConflict: "property_id" },
  );
  if (error) {
    console.error("[pannello] salva scheda:", error.message);
    return errore(m.schedaNonSalvata);
  }
  const { data: dopo } = await supabase
    .from("fact_sheet")
    .select("verified_at, property (status)")
    .eq("property_id", id)
    .single();
  await aggiornaPagina(supabase, id);
  refresh();
  if (dopo && !dopo.verified_at && uno(dopo.property)?.status === "online") {
    return fatto(m.schedaSospesa);
  }
  return fatto(dopo?.verified_at ? m.schedaUguale : m.schedaRileggi);
}

export async function verificaScheda(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "id");
  const { data: s } = await supabase
    .from("fact_sheet")
    .select("floor, heating, availability, notes")
    .eq("property_id", id)
    .maybeSingle();
  if (!s) return errore(m.primaSalvaScheda);
  const lingua = await linguaDi(supabase, id);

  // Con la verifica arrivano anche le traduzioni dei testi della scheda, se mancano (un
  // testo originale cambiato perde le sue): quelle già fatte o corrette restano.
  const originale = {
    piano: testo(s.floor, lingua),
    riscaldamento: testo(s.heating, lingua),
    disponibilita: testo(s.availability, lingua),
    note: elenco(s.notes, lingua),
  };
  const daTradurre = [s.floor, s.heating, s.availability].some((v) => senzaTraduzioni(v, lingua)) ||
    (originale.note.length > 0 && senzaTraduzioni(s.notes, lingua));
  const t = daTradurre ? await traduci(originale, lingua) : null;
  const { data, error } = await supabase
    .from("fact_sheet")
    .update({
      verified_by: agente.nome,
      verified_at: oggi(),
      ...(t && {
        floor: conTraduzioni(originale.piano, t, "piano", lingua),
        heating: conTraduzioni(originale.riscaldamento, t, "riscaldamento", lingua),
        availability: conTraduzioni(originale.disponibilita, t, "disponibilita", lingua),
        notes: conTraduzioni(originale.note, t, "note", lingua),
      }),
    })
    .eq("property_id", id)
    .select("id");
  if (error || !data?.length) return errore(m.primaSalvaScheda);
  await aggiornaPagina(supabase, id);
  refresh();
  if (!daTradurre) return fatto(m.verificata);
  return fatto(t ? m.verificataTradotta : `Scheda verificata.${m.senzaTraduzione}`);
}

// --- Presentazione ---------------------------------------------------------------------

const MAX_PRESENTAZIONE = 1500;

/**
 * Scrive con l'AI una bozza della presentazione, dai soli dati della scheda e dalle stanze
 * approvate, e la salva da approvare. Sostituisce il testo che c'era.
 */
export async function bozzaPresentazione(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "id");
  const { data: p } = await supabase
    .from("property")
    .select("title, locality, overview, language, fact_sheet (*), room (name, story, position, approved_at)")
    .eq("id", id)
    .maybeSingle();
  if (!p) return errore(m.immobileNonTrovato);
  const s = uno(p.fact_sheet);
  if (!s) return errore(m.primaCompila);
  const lingua = linguaValida(p.language) ?? "it";

  const { system, prompt } = promptPresentazione({
    lingua,
    titolo: testo(p.title, lingua),
    localita: p.locality,
    scheda: {
      prezzo: { importo: Number(s.price_amount), valuta: s.price_currency },
      spese_mensili:
        s.monthly_fees_amount == null
          ? undefined
          : { importo: Number(s.monthly_fees_amount), valuta: s.monthly_fees_currency },
      superficie_m2: Number(s.surface_m2),
      locali: s.rooms_count,
      piano: testo(s.floor, lingua),
      ascensore: s.has_elevator,
      classe_energetica: s.energy_class,
      anno_costruzione: s.year_built ?? undefined,
      riscaldamento: testo(s.heating, lingua),
      disponibilita: testo(s.availability, lingua),
      verificato_da: "",
      verificato_il: "",
    },
    note: elenco(s.notes, lingua),
    // Solo le stanze approvate: le altre la guida non le racconta.
    stanze: [...p.room]
      .filter((r) => r.approved_at && testo(r.story, lingua))
      .sort((a, b) => a.position - b.position)
      .map((r) => ({ nome: testo(r.name, lingua), racconto: testo(r.story, lingua) })),
  });

  let bozza: string;
  try {
    const { text } = await generateText({
      model: MODELLO_GUIDA,
      system,
      prompt,
      maxOutputTokens: 600,
      providerOptions: OPZIONI_GATEWAY_UE,
    });
    bozza = text.trim().slice(0, MAX_PRESENTAZIONE);
  } catch (e) {
    console.error("[pannello] bozza presentazione:", e instanceof Error ? e.message : e);
    return errore(m.aiNonRisponde);
  }
  if (!bozza) return errore(m.aiVuota);

  const { error } = await supabase
    .from("property")
    .update({ overview: conTesto(p.overview, bozza, lingua), overview_approved_at: null })
    .eq("id", id);
  if (error) return errore(m.bozzaNonSalvata);
  await aggiornaPagina(supabase, id);
  refresh();
  return fatto(m.bozzaPronta);
}

export async function salvaPresentazione(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const c = tp.comune;
  const id = campo(fd, "id");
  const nuovo = campo(fd, "presentazione");
  if (nuovo.length > MAX_PRESENTAZIONE) {
    return errore(m.troppoLungo(MAX_PRESENTAZIONE));
  }
  const { data: prima } = await supabase
    .from("property")
    .select("overview, overview_approved_at, language")
    .eq("id", id)
    .single();
  if (!prima) return errore(m.immobileNonTrovato);
  const lingua = linguaValida(prima.language) ?? "it";

  const cambiato = nuovo !== testo(prima.overview, lingua);
  const { error } = await supabase
    .from("property")
    .update({
      overview: conTesto(prima.overview, nuovo, lingua),
      // Un testo cambiato va riletto e approvato di nuovo prima di arrivare ai compratori.
      overview_approved_at: cambiato ? null : prima.overview_approved_at,
    })
    .eq("id", id);
  if (error) return errore(m.nonSalvata);
  await aggiornaPagina(supabase, id);
  refresh();
  return fatto(cambiato && prima.overview_approved_at ? m.daRiapprovare : c.salvata);
}

export async function approvaPresentazione(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "id");
  const approva = campo(fd, "approva") === "si";
  let aggiorna: { overview_approved_at: string | null; overview?: { [k: string]: Json } } = {
    overview_approved_at: null,
  };
  let tradotto = true;
  if (approva) {
    const { data: p } = await supabase.from("property").select("overview, language").eq("id", id).single();
    const lingua = linguaValida(p?.language ?? "") ?? "it";
    const presentazione = testo(p?.overview, lingua);
    if (!presentazione) return errore(m.primaPresentazione);
    aggiorna = { overview_approved_at: new Date().toISOString() };
    // Le traduzioni già fatte (o corrette nel pannello) restano finché l'originale non cambia.
    if (senzaTraduzioni(p?.overview, lingua)) {
      const t = await traduci({ presentazione }, lingua);
      tradotto = !!t;
      if (t) aggiorna.overview = conTraduzioni(presentazione, t, "presentazione", lingua);
    }
  }
  const { error } = await supabase.from("property").update(aggiorna).eq("id", id);
  if (error) {
    return errore(approva ? m.primaPresentazione : m.nonSalvato);
  }
  await aggiornaPagina(supabase, id);
  refresh();
  if (!approva) return fatto(m.approvazioneTolta);
  return fatto(
    tradotto
      ? m.presApprovataTradotta
      : `${m.presApprovata}${m.senzaTraduzione}`,
  );
}

// --- Stanze -----------------------------------------------------------------------------

export async function aggiungiStanza(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "id");
  const nome = campo(fd, "nome");
  if (!nome || nome.length > 60) return errore(m.nomeStanza);

  const { data: stanze } = await supabase.from("room").select("slug, position").eq("property_id", id);
  const usati = new Set((stanze ?? []).map((s) => s.slug));
  const base = slugDa(nome) || "stanza";
  let slug = base;
  for (let i = 2; usati.has(slug); i++) slug = `${base}-${i}`;
  const posizione = Math.max(0, ...(stanze ?? []).map((s) => s.position)) + 1;
  const lingua = await linguaDi(supabase, id);

  const { error } = await supabase.from("room").insert({
    property_id: id,
    agency_id: agente.agenziaId,
    slug,
    position: posizione,
    name: { [lingua]: nome },
  });
  if (error) return errore(m.stanzaNonAggiunta);
  refresh();
  return fatto(m.stanzaAggiunta);
}

export async function salvaStanza(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const c = tp.comune;
  const id = campo(fd, "stanza");
  const nome = campo(fd, "nome");
  const racconto = campo(fd, "racconto");
  const posizione = numero(campo(fd, "posizione"));
  if (!nome) return errore(m.stanzaSenzaNome);
  if (racconto.length > 2000) return errore(m.troppoLungo(2000));

  const { data: prima } = await supabase
    .from("room")
    .select("property_id, name, story, approved_at")
    .eq("id", id)
    .single();
  if (!prima) return errore(m.stanzaNonTrovata);
  const lingua = await linguaDi(supabase, prima.property_id);

  const cambiato = nome !== testo(prima.name, lingua) || racconto !== testo(prima.story, lingua);
  const { error } = await supabase
    .from("room")
    .update({
      name: conTesto(prima.name, nome, lingua),
      story: conTesto(prima.story, racconto, lingua),
      position: posizione !== null && Number.isInteger(posizione) ? posizione : undefined,
      // Un testo cambiato va riletto e approvato di nuovo prima di arrivare ai compratori.
      approved_at: cambiato ? null : prima.approved_at,
    })
    .eq("id", id);
  if (error) return errore(m.nonSalvata);
  await aggiornaPagina(supabase, prima.property_id);
  refresh();
  return fatto(cambiato && prima.approved_at ? m.daRiapprovare : c.salvata);
}

export async function approvaStanza(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "stanza");
  const approva = campo(fd, "approva") === "si";
  let aggiorna: { approved_at: string | null; name?: { [k: string]: Json }; story?: { [k: string]: Json } } = {
    approved_at: null,
  };
  let tradotto = true;
  if (approva) {
    const { data: r } = await supabase.from("room").select("name, story, property_id").eq("id", id).single();
    if (!r) return errore(m.stanzaNonTrovata);
    const lingua = await linguaDi(supabase, r.property_id);
    const nome = testo(r.name, lingua);
    const racconto = testo(r.story, lingua);
    if (!racconto) return errore(m.primaTestoStanza);
    aggiorna = { approved_at: new Date().toISOString() };
    // Le traduzioni già fatte (o corrette nel pannello) restano finché l'originale non cambia.
    if (senzaTraduzioni(r.name, lingua) || senzaTraduzioni(r.story, lingua)) {
      const t = await traduci({ nome, racconto }, lingua);
      tradotto = !!t;
      if (t) {
        aggiorna.name = conTraduzioni(nome, t, "nome", lingua);
        aggiorna.story = conTraduzioni(racconto, t, "racconto", lingua);
      }
    }
  }
  const { data, error } = await supabase
    .from("room")
    .update(aggiorna)
    .eq("id", id)
    .select("property_id")
    .single();
  if (error) {
    return errore(approva ? m.primaTestoStanza : m.nonSalvato);
  }
  await aggiornaPagina(supabase, data.property_id);
  refresh();
  if (!approva) return fatto(m.approvazioneTolta);
  return fatto(tradotto ? m.approvataTradotta : `Approvata.${m.senzaTraduzione}`);
}

export async function eliminaStanza(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "stanza");
  const { data, error } = await supabase.from("room").delete().eq("id", id).select("property_id").single();
  if (error) return errore(m.nonEliminata);
  await aggiornaPagina(supabase, data.property_id);
  refresh();
  return fatto(m.eliminata);
}

// --- Foto -------------------------------------------------------------------------------

const ESTENSIONI: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Prepara il caricamento di una foto: restituisce un URL firmato su cui il browser carica
 * il file direttamente su Supabase (così non passa dal server e non c'è il limite di
 * dimensione delle azioni). La cartella è sempre {agenzia}/{immobile}/.
 */
export async function preparaFoto(
  propertyId: string,
  tipo: string,
): Promise<{ percorso: string; url: string } | { errore: string }> {
  const { supabase, agente } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const estensione = ESTENSIONI[tipo];
  if (!estensione) return { errore: m.formatoFoto };
  const { data: immobile } = await supabase.from("property").select("id").eq("id", propertyId).maybeSingle();
  if (!immobile) return { errore: m.immobileNonTrovato };

  const percorso = `${agente.agenziaId}/${propertyId}/${crypto.randomUUID()}.${estensione}`;
  const { data, error } = await supabase.storage.from(BUCKET_FOTO).createSignedUploadUrl(percorso);
  if (error) {
    console.error("[pannello] url caricamento:", error.message);
    return { errore: m.caricamentoNonDisponibile };
  }
  return { percorso, url: data.signedUrl };
}

/** Dopo il caricamento: salva la foto nell'immobile. La prima diventa la copertina. */
export async function registraFoto(
  propertyId: string,
  percorso: string,
  stanzaId: string | null,
): Promise<{ errore?: string }> {
  const { supabase, agente } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  if (!percorso.startsWith(`${agente.agenziaId}/${propertyId}/`)) return { errore: m.percorsoNonValido };

  const { data: esistenti } = await supabase
    .from("photo")
    .select("position, is_cover")
    .eq("property_id", propertyId);
  const stanza = stanzaId ? await stanzaDellImmobile(supabase, stanzaId, propertyId) : null;
  const { error } = await supabase.from("photo").insert({
    property_id: propertyId,
    agency_id: agente.agenziaId,
    room_id: stanza,
    storage_path: percorso,
    position: Math.max(0, ...(esistenti ?? []).map((f) => f.position)) + 1,
    is_cover: !(esistenti ?? []).some((f) => f.is_cover),
  });
  if (error) {
    console.error("[pannello] registra foto:", error.message);
    await supabase.storage.from(BUCKET_FOTO).remove([percorso]);
    return { errore: m.fotoNonSalvata };
  }
  await aggiornaPagina(supabase, propertyId);
  return {};
}

async function stanzaDellImmobile(supabase: Client, stanzaId: string, propertyId: string) {
  const { data } = await supabase
    .from("room")
    .select("id")
    .eq("id", stanzaId)
    .eq("property_id", propertyId)
    .maybeSingle();
  return data?.id ?? null;
}

export async function salvaFoto(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const c = tp.comune;
  const id = campo(fd, "foto");
  const { data: prima } = await supabase.from("photo").select("property_id, caption").eq("id", id).single();
  if (!prima) return errore(m.fotoNonTrovata);
  const stanzaId = campo(fd, "stanza");
  const stanza = stanzaId ? await stanzaDellImmobile(supabase, stanzaId, prima.property_id) : null;
  const didascalia = campo(fd, "didascalia").slice(0, 200);
  const lingua = await linguaDi(supabase, prima.property_id);
  let caption = conTesto(prima.caption, didascalia, lingua);
  let tradotto = true;
  if (didascalia && senzaTraduzioni(caption, lingua)) {
    const t = await traduci({ didascalia }, lingua);
    tradotto = !!t;
    caption = conTraduzioni(didascalia, t, "didascalia", lingua);
  }
  const { error } = await supabase
    .from("photo")
    .update({ room_id: stanza, caption })
    .eq("id", id);
  if (error) return errore(m.nonSalvata);
  await aggiornaPagina(supabase, prima.property_id);
  refresh();
  return tradotto ? fatto(c.salvato) : fatto(`${m.salvataPunto}${m.senzaTraduzioneRisalva}`);
}

export async function copertinaFoto(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "foto");
  const { data: foto } = await supabase.from("photo").select("property_id").eq("id", id).single();
  if (!foto) return errore(m.fotoNonTrovata);
  // Una sola copertina per immobile (indice unico): prima si toglie quella vecchia.
  await supabase.from("photo").update({ is_cover: false }).eq("property_id", foto.property_id).eq("is_cover", true);
  const { error } = await supabase.from("photo").update({ is_cover: true }).eq("id", id);
  if (error) return errore(m.nonSalvato);
  await aggiornaPagina(supabase, foto.property_id);
  refresh();
  return fatto(m.copertinaCambiata);
}

export async function eliminaFoto(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const id = campo(fd, "foto");
  const { data: foto, error } = await supabase
    .from("photo")
    .delete()
    .eq("id", id)
    .select("property_id, storage_path, is_cover")
    .single();
  if (error || !foto) return errore(m.nonEliminata);
  if (foto.is_cover) {
    // Senza copertina la pagina non ha la foto principale: diventa copertina la prima rimasta.
    const { data: prima } = await supabase
      .from("photo")
      .select("id")
      .eq("property_id", foto.property_id)
      .order("position")
      .limit(1)
      .maybeSingle();
    if (prima) await supabase.from("photo").update({ is_cover: true }).eq("id", prima.id);
  }
  if (!foto.storage_path.startsWith("/")) {
    await supabase.storage.from(BUCKET_FOTO).remove([foto.storage_path]);
  }
  await aggiornaPagina(supabase, foto.property_id);
  refresh();
  return fatto(m.eliminata);
}

// --- Traduzioni -------------------------------------------------------------------------

/** Il valore per lingua con le traduzioni del modulo (campi `{campo}.{lingua}`); l'originale resta. */
function conTraduzioniDalModulo(
  base: Json | null | undefined,
  c: string,
  fd: FormData,
  lingua: Lingua,
  elencoRighe = false,
) {
  const valore: { [k: string]: Json } =
    base && typeof base === "object" && !Array.isArray(base) ? { ...(base as { [k: string]: Json }) } : {};
  for (const l of altre(lingua)) {
    if (!fd.has(`${c}.${l}`)) continue;
    const nuovo = campo(fd, `${c}.${l}`);
    // Un campo svuotato torna all'originale.
    if (!nuovo) delete valore[l];
    else valore[l] = elencoRighe ? righe(nuovo) : nuovo;
  }
  return valore;
}

/**
 * Salva le traduzioni corrette a mano. Non tocca l'originale, quindi verifica e approvazioni
 * restano (i trigger del database guardano solo la lingua originale).
 */
export async function salvaTraduzioni(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const tabella = campo(fd, "tabella");
  const id = campo(fd, "id");
  let propertyId: string | undefined;
  let errorDb: { message: string } | null = null;

  if (tabella === "room") {
    const { data: r } = await supabase.from("room").select("property_id, name, story").eq("id", id).maybeSingle();
    if (!r) return errore(m.stanzaNonTrovata);
    propertyId = r.property_id;
    const lingua = await linguaDi(supabase, propertyId);
    ({ error: errorDb } = await supabase
      .from("room")
      .update({
        name: conTraduzioniDalModulo(r.name, "name", fd, lingua),
        story: conTraduzioniDalModulo(r.story, "story", fd, lingua),
      })
      .eq("id", id));
  } else if (tabella === "property") {
    const { data: p } = await supabase.from("property").select("overview, language").eq("id", id).maybeSingle();
    if (!p) return errore(m.immobileNonTrovato);
    propertyId = id;
    const lingua = linguaValida(p.language) ?? "it";
    ({ error: errorDb } = await supabase
      .from("property")
      .update({ overview: conTraduzioniDalModulo(p.overview, "overview", fd, lingua) })
      .eq("id", id));
  } else if (tabella === "fact_sheet") {
    const { data: f } = await supabase
      .from("fact_sheet")
      .select("floor, heating, availability, notes")
      .eq("property_id", id)
      .maybeSingle();
    if (!f) return errore(m.schedaNonTrovata);
    propertyId = id;
    const lingua = await linguaDi(supabase, id);
    ({ error: errorDb } = await supabase
      .from("fact_sheet")
      .update({
        floor: conTraduzioniDalModulo(f.floor, "floor", fd, lingua),
        heating: conTraduzioniDalModulo(f.heating, "heating", fd, lingua),
        availability: conTraduzioniDalModulo(f.availability, "availability", fd, lingua),
        notes: conTraduzioniDalModulo(f.notes, "notes", fd, lingua, true),
      })
      .eq("property_id", id));
  } else {
    return errore(m.richiestaNonValida);
  }
  if (errorDb) {
    console.error("[pannello] salva traduzioni:", errorDb.message);
    return errore(m.nonSalvate);
  }
  await aggiornaPagina(supabase, propertyId);
  refresh();
  return fatto(m.traduzioniSalvate);
}

/** Traduce di nuovo con l'AI un testo già approvato (dopo una traduzione non riuscita). */
export async function traduciOra(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t: tp } = await pannelloIn();
  const m = tp.azioni;
  const tabella = campo(fd, "tabella");
  const id = campo(fd, "id");
  let propertyId = id;

  if (tabella === "room") {
    const { data: r } = await supabase.from("room").select("property_id, name, story").eq("id", id).maybeSingle();
    if (!r) return errore(m.stanzaNonTrovata);
    propertyId = r.property_id;
    const lingua = await linguaDi(supabase, propertyId);
    const nome = testo(r.name, lingua);
    const racconto = testo(r.story, lingua);
    const t = await traduci({ nome, racconto }, lingua);
    if (!t) return errore(m.traduzioneNonRiuscita);
    const { error } = await supabase
      .from("room")
      .update({
        name: conTraduzioni(nome, t, "nome", lingua),
        story: conTraduzioni(racconto, t, "racconto", lingua),
      })
      .eq("id", id);
    if (error) return errore(m.nonSalvate);
  } else if (tabella === "property") {
    const { data: p } = await supabase.from("property").select("overview, language").eq("id", id).maybeSingle();
    const lingua = linguaValida(p?.language ?? "") ?? "it";
    const presentazione = testo(p?.overview, lingua);
    if (!presentazione) return errore(m.primaScriviPresentazione);
    const t = await traduci({ presentazione }, lingua);
    if (!t) return errore(m.traduzioneNonRiuscita);
    const { error } = await supabase
      .from("property")
      .update({ overview: conTraduzioni(presentazione, t, "presentazione", lingua) })
      .eq("id", id);
    if (error) return errore(m.nonSalvate);
  } else if (tabella === "fact_sheet") {
    const { data: s } = await supabase
      .from("fact_sheet")
      .select("floor, heating, availability, notes")
      .eq("property_id", id)
      .maybeSingle();
    if (!s) return errore(m.schedaNonTrovata);
    const lingua = await linguaDi(supabase, id);
    const originale = {
      piano: testo(s.floor, lingua),
      riscaldamento: testo(s.heating, lingua),
      disponibilita: testo(s.availability, lingua),
      note: elenco(s.notes, lingua),
    };
    const t = await traduci(originale, lingua);
    if (!t) return errore(m.traduzioneNonRiuscita);
    const { error } = await supabase
      .from("fact_sheet")
      .update({
        floor: conTraduzioni(originale.piano, t, "piano", lingua),
        heating: conTraduzioni(originale.riscaldamento, t, "riscaldamento", lingua),
        availability: conTraduzioni(originale.disponibilita, t, "disponibilita", lingua),
        notes: conTraduzioni(originale.note, t, "note", lingua),
      })
      .eq("property_id", id);
    if (error) return errore(m.nonSalvate);
  } else {
    return errore(m.richiestaNonValida);
  }
  await aggiornaPagina(supabase, propertyId);
  refresh();
  return fatto(m.tradotto);
}
