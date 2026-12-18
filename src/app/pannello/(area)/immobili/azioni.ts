"use server";

import { generateText } from "ai";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { campo, errore, fatto, type Esito } from "@/lib/pannello/esito";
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

// --- Immobile ---------------------------------------------------------------------------

export async function creaImmobile(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const titolo = campo(fd, "titolo");
  const localita = campo(fd, "localita");
  const agenteId = campo(fd, "agente") || agente.id;
  if (!titolo) return errore("Scrivi un titolo, per esempio «Appartamento con terrazza».");
  if (!localita) return errore("Scrivi la località.");
  if (titolo.length > 120 || localita.length > 80) return errore("Titolo o località troppo lunghi.");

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
        title: { it: titolo },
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
      return errore("Non è stato possibile creare l'immobile.");
    }
    id = data.id;
  }
  if (!id) return errore("Non è stato possibile creare l'immobile.");
  redirect(`/pannello/immobili/${id}`);
}

export async function salvaImmobile(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "id");
  const titolo = campo(fd, "titolo");
  const localita = campo(fd, "localita");
  if (!titolo || !localita) return errore("Titolo e località servono.");

  const { data: prima, error: e1 } = await supabase
    .from("property")
    .select("slug, status, title, suggested_questions")
    .eq("id", id)
    .single();
  if (e1) return errore("Immobile non trovato.");

  let slug = prima.slug;
  const nuovoSlug = campo(fd, "slug");
  if (fd.has("slug") && nuovoSlug !== prima.slug) {
    if (prima.status === "online") {
      return errore("L'indirizzo della pagina non si cambia mentre è online: i QR stampati smetterebbero di funzionare.");
    }
    if (!FORMATO_SLUG.test(nuovoSlug) || nuovoSlug.length > 60) {
      return errore("Indirizzo della pagina: solo lettere minuscole, numeri e trattini.");
    }
    slug = nuovoSlug;
  }

  const { error } = await supabase
    .from("property")
    .update({
      title: conTesto(prima.title, titolo),
      locality: localita,
      address: campo(fd, "indirizzo") || null,
      agent_id: campo(fd, "agente"),
      slug,
      suggested_questions: conElenco(prima.suggested_questions, righe(campo(fd, "domande")).slice(0, 5)),
    })
    .eq("id", id);
  if (error?.code === GIA_USATO) return errore("Questo indirizzo della pagina è già usato.");
  if (error) {
    console.error("[pannello] salva immobile:", error.message);
    return errore("Non salvato, riprova.");
  }
  if (prima.slug) updateTag(`immobile:${prima.slug}`);
  if (slug && slug !== prima.slug) updateTag(`immobile:${slug}`);
  refresh();
  return fatto();
}

export async function cambiaStato(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "id");
  const stato = campo(fd, "stato");
  if (stato !== "online" && stato !== "draft" && stato !== "sold") return errore("Stato non valido.");

  if (stato === "online") {
    const { data } = await supabase
      .from("property")
      .select("slug, fact_sheet (verified_at)")
      .eq("id", id)
      .single();
    if (!data?.slug) return errore("Manca l'indirizzo della pagina.");
    if (!uno(data.fact_sheet)?.verified_at) {
      return errore("Prima conferma la scheda dati: senza verifica la pagina non va online.");
    }
  }
  const { error } = await supabase.from("property").update({ status: stato }).eq("id", id);
  if (error) return errore("Non salvato, riprova.");
  await aggiornaPagina(supabase, id);
  refresh();
  return fatto(stato === "online" ? "Pubblicato" : "Salvato");
}

export async function eliminaImmobile(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "id");
  const { data } = await supabase
    .from("property")
    .select("status, photo (storage_path), lead (count)")
    .eq("id", id)
    .single();
  if (!data) return errore("Immobile non trovato.");
  if (data.status === "online") return errore("Prima togli l'immobile da online.");
  if ((data.lead[0]?.count ?? 0) > 0) {
    return errore("Ha già dei contatti: segnalo come venduto invece di eliminarlo.");
  }

  const file = data.photo.map((f) => f.storage_path).filter((p) => !p.startsWith("/"));
  if (file.length > 0) await supabase.storage.from(BUCKET_FOTO).remove(file);
  const { error } = await supabase.from("property").delete().eq("id", id);
  if (error) return errore("Non eliminato, riprova.");
  redirect("/pannello/immobili");
}

// --- Scheda dati ------------------------------------------------------------------------

export async function salvaScheda(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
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

  if (prezzo === null) return errore("Prezzo: scrivi solo il numero, per esempio 485000.");
  if (campo(fd, "spese") && spese === null) return errore("Spese mensili: scrivi solo il numero.");
  if (!superficie) return errore("Superficie: scrivi i m², per esempio 92.");
  if (!locali || !Number.isInteger(locali)) return errore("Locali: un numero intero, per esempio 4.");
  if (campo(fd, "anno") && (anno === null || anno < 1000 || anno > 2100)) {
    return errore("Anno di costruzione: quattro cifre, per esempio 1998.");
  }
  if (!testi.piano || !testi.classe || !testi.riscaldamento || !testi.disponibilita) {
    return errore("Compila piano, classe energetica, riscaldamento e disponibilità.");
  }
  if (ascensore !== "si" && ascensore !== "no") return errore("Indica se c'è l'ascensore.");

  const { data: prima } = await supabase
    .from("fact_sheet")
    .select("floor, heating, availability, notes")
    .eq("property_id", id)
    .maybeSingle();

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
      floor: conTesto(prima?.floor, testi.piano),
      has_elevator: ascensore === "si",
      energy_class: testi.classe.slice(0, 10),
      year_built: anno,
      heating: conTesto(prima?.heating, testi.riscaldamento),
      availability: conTesto(prima?.availability, testi.disponibilita),
      notes: conElenco(prima?.notes, righe(campo(fd, "note"))),
    },
    { onConflict: "property_id" },
  );
  if (error) {
    console.error("[pannello] salva scheda:", error.message);
    return errore("Non salvata: controlla i valori e riprova.");
  }
  const { data: dopo } = await supabase
    .from("fact_sheet")
    .select("verified_at, property (status)")
    .eq("property_id", id)
    .single();
  await aggiornaPagina(supabase, id);
  refresh();
  if (dopo && !dopo.verified_at && uno(dopo.property)?.status === "online") {
    return fatto("Salvata. La pagina pubblica è sospesa finché non confermi di nuovo la scheda.");
  }
  return fatto(dopo?.verified_at ? "Salvata, niente è cambiato." : "Salvata. Ora rileggila e conferma che è tutto corretto.");
}

export async function verificaScheda(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const id = campo(fd, "id");
  const { data, error } = await supabase
    .from("fact_sheet")
    .update({ verified_by: agente.nome, verified_at: oggi() })
    .eq("property_id", id)
    .select("id");
  if (error || !data?.length) return errore("Prima salva la scheda dati.");
  await aggiornaPagina(supabase, id);
  refresh();
  return fatto("Scheda verificata");
}

// --- Presentazione ---------------------------------------------------------------------

const MAX_PRESENTAZIONE = 1500;

/**
 * Scrive con l'AI una bozza della presentazione, dai soli dati della scheda e dalle stanze
 * approvate, e la salva da approvare. Sostituisce il testo che c'era.
 */
export async function bozzaPresentazione(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "id");
  const { data: p } = await supabase
    .from("property")
    .select("title, locality, overview, fact_sheet (*), room (name, story, position, approved_at)")
    .eq("id", id)
    .maybeSingle();
  if (!p) return errore("Immobile non trovato.");
  const s = uno(p.fact_sheet);
  if (!s) return errore("Prima compila e salva la scheda dati: la bozza parte da lì.");

  const { system, prompt } = promptPresentazione({
    titolo: testo(p.title),
    localita: p.locality,
    scheda: {
      prezzo: { importo: Number(s.price_amount), valuta: s.price_currency },
      spese_mensili:
        s.monthly_fees_amount == null
          ? undefined
          : { importo: Number(s.monthly_fees_amount), valuta: s.monthly_fees_currency },
      superficie_m2: Number(s.surface_m2),
      locali: s.rooms_count,
      piano: testo(s.floor),
      ascensore: s.has_elevator,
      classe_energetica: s.energy_class,
      anno_costruzione: s.year_built ?? undefined,
      riscaldamento: testo(s.heating),
      disponibilita: testo(s.availability),
      verificato_da: "",
      verificato_il: "",
    },
    note: elenco(s.notes),
    // Solo le stanze approvate: le altre la guida non le racconta.
    stanze: [...p.room]
      .filter((r) => r.approved_at && testo(r.story))
      .sort((a, b) => a.position - b.position)
      .map((r) => ({ nome: testo(r.name), racconto: testo(r.story) })),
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
    return errore("L'AI non ha risposto, riprova tra poco.");
  }
  if (!bozza) return errore("L'AI non ha scritto niente, riprova.");

  const { error } = await supabase
    .from("property")
    .update({ overview: conTesto(p.overview, bozza), overview_approved_at: null })
    .eq("id", id);
  if (error) return errore("Bozza non salvata, riprova.");
  await aggiornaPagina(supabase, id);
  refresh();
  return fatto("Bozza pronta: rileggila, correggila se serve e approvala.");
}

export async function salvaPresentazione(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "id");
  const nuovo = campo(fd, "presentazione");
  if (nuovo.length > MAX_PRESENTAZIONE) {
    return errore(`Testo troppo lungo (massimo ${MAX_PRESENTAZIONE} caratteri).`);
  }
  const { data: prima } = await supabase
    .from("property")
    .select("overview, overview_approved_at")
    .eq("id", id)
    .single();
  if (!prima) return errore("Immobile non trovato.");

  const cambiato = nuovo !== testo(prima.overview);
  const { error } = await supabase
    .from("property")
    .update({
      overview: conTesto(prima.overview, nuovo),
      // Un testo cambiato va riletto e approvato di nuovo prima di arrivare ai compratori.
      overview_approved_at: cambiato ? null : prima.overview_approved_at,
    })
    .eq("id", id);
  if (error) return errore("Non salvata, riprova.");
  await aggiornaPagina(supabase, id);
  refresh();
  return fatto(cambiato && prima.overview_approved_at ? "Salvata. Il testo è cambiato: va approvato di nuovo." : "Salvata");
}

export async function approvaPresentazione(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "id");
  const approva = campo(fd, "approva") === "si";
  const { error } = await supabase
    .from("property")
    .update({ overview_approved_at: approva ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) {
    return errore(approva ? "Prima scrivi e salva la presentazione." : "Non salvato, riprova.");
  }
  await aggiornaPagina(supabase, id);
  refresh();
  return fatto(approva ? "Approvata: la guida apre con questa presentazione." : "Approvazione tolta");
}

// --- Stanze -----------------------------------------------------------------------------

export async function aggiungiStanza(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const id = campo(fd, "id");
  const nome = campo(fd, "nome");
  if (!nome || nome.length > 60) return errore("Scrivi il nome della stanza, per esempio «Cucina».");

  const { data: stanze } = await supabase.from("room").select("slug, position").eq("property_id", id);
  const usati = new Set((stanze ?? []).map((s) => s.slug));
  const base = slugDa(nome) || "stanza";
  let slug = base;
  for (let i = 2; usati.has(slug); i++) slug = `${base}-${i}`;
  const posizione = Math.max(0, ...(stanze ?? []).map((s) => s.position)) + 1;

  const { error } = await supabase.from("room").insert({
    property_id: id,
    agency_id: agente.agenziaId,
    slug,
    position: posizione,
    name: { it: nome },
  });
  if (error) return errore("Stanza non aggiunta, riprova.");
  refresh();
  return fatto("Stanza aggiunta");
}

export async function salvaStanza(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "stanza");
  const nome = campo(fd, "nome");
  const racconto = campo(fd, "racconto");
  const posizione = numero(campo(fd, "posizione"));
  if (!nome) return errore("La stanza ha bisogno di un nome.");
  if (racconto.length > 2000) return errore("Testo troppo lungo (massimo 2000 caratteri).");

  const { data: prima } = await supabase
    .from("room")
    .select("property_id, name, story, approved_at")
    .eq("id", id)
    .single();
  if (!prima) return errore("Stanza non trovata.");

  const cambiato =
    nome !== (prima.name as Record<string, string>)?.it ||
    racconto !== ((prima.story as Record<string, string>)?.it ?? "");
  const { error } = await supabase
    .from("room")
    .update({
      name: conTesto(prima.name, nome),
      story: conTesto(prima.story, racconto),
      position: posizione !== null && Number.isInteger(posizione) ? posizione : undefined,
      // Un testo cambiato va riletto e approvato di nuovo prima di arrivare ai compratori.
      approved_at: cambiato ? null : prima.approved_at,
    })
    .eq("id", id);
  if (error) return errore("Non salvata, riprova.");
  await aggiornaPagina(supabase, prima.property_id);
  refresh();
  return fatto(cambiato && prima.approved_at ? "Salvata. Il testo è cambiato: va approvato di nuovo." : "Salvata");
}

export async function approvaStanza(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "stanza");
  const approva = campo(fd, "approva") === "si";
  const { data, error } = await supabase
    .from("room")
    .update({ approved_at: approva ? new Date().toISOString() : null })
    .eq("id", id)
    .select("property_id")
    .single();
  if (error) {
    return errore(approva ? "Prima scrivi e salva il testo della stanza." : "Non salvato, riprova.");
  }
  await aggiornaPagina(supabase, data.property_id);
  refresh();
  return fatto(approva ? "Approvata" : "Approvazione tolta");
}

export async function eliminaStanza(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "stanza");
  const { data, error } = await supabase.from("room").delete().eq("id", id).select("property_id").single();
  if (error) return errore("Non eliminata, riprova.");
  await aggiornaPagina(supabase, data.property_id);
  refresh();
  return fatto("Eliminata");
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
  const estensione = ESTENSIONI[tipo];
  if (!estensione) return { errore: "Formato non supportato: usa JPG, PNG o WebP." };
  const { data: immobile } = await supabase.from("property").select("id").eq("id", propertyId).maybeSingle();
  if (!immobile) return { errore: "Immobile non trovato." };

  const percorso = `${agente.agenziaId}/${propertyId}/${crypto.randomUUID()}.${estensione}`;
  const { data, error } = await supabase.storage.from(BUCKET_FOTO).createSignedUploadUrl(percorso);
  if (error) {
    console.error("[pannello] url caricamento:", error.message);
    return { errore: "Caricamento non disponibile, riprova." };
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
  if (!percorso.startsWith(`${agente.agenziaId}/${propertyId}/`)) return { errore: "Percorso non valido." };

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
    return { errore: "Foto non salvata, riprova." };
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
  const id = campo(fd, "foto");
  const { data: prima } = await supabase.from("photo").select("property_id, caption").eq("id", id).single();
  if (!prima) return errore("Foto non trovata.");
  const stanzaId = campo(fd, "stanza");
  const stanza = stanzaId ? await stanzaDellImmobile(supabase, stanzaId, prima.property_id) : null;
  const { error } = await supabase
    .from("photo")
    .update({
      room_id: stanza,
      caption: conTesto(prima.caption, campo(fd, "didascalia").slice(0, 200)),
    })
    .eq("id", id);
  if (error) return errore("Non salvata, riprova.");
  await aggiornaPagina(supabase, prima.property_id);
  refresh();
  return fatto();
}

export async function copertinaFoto(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "foto");
  const { data: foto } = await supabase.from("photo").select("property_id").eq("id", id).single();
  if (!foto) return errore("Foto non trovata.");
  // Una sola copertina per immobile (indice unico): prima si toglie quella vecchia.
  await supabase.from("photo").update({ is_cover: false }).eq("property_id", foto.property_id).eq("is_cover", true);
  const { error } = await supabase.from("photo").update({ is_cover: true }).eq("id", id);
  if (error) return errore("Non salvato, riprova.");
  await aggiornaPagina(supabase, foto.property_id);
  refresh();
  return fatto("Copertina cambiata");
}

export async function eliminaFoto(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const id = campo(fd, "foto");
  const { data: foto, error } = await supabase
    .from("photo")
    .delete()
    .eq("id", id)
    .select("property_id, storage_path, is_cover")
    .single();
  if (error || !foto) return errore("Non eliminata, riprova.");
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
  return fatto("Eliminata");
}
