"use server";

import { refresh, updateTag } from "next/cache";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { campo, errore, fatto, type Esito } from "@/lib/pannello/esito";
import { pannelloIn } from "@/lib/pannello/lingua";

type Client = Awaited<ReturnType<typeof agenteCorrente>>["supabase"];

/** Svuota la cache della pagina pubblica, così la guida usa subito la risposta. */
async function aggiornaGuida(supabase: Client, domandaId: string) {
  const { data } = await supabase
    .from("question")
    .select("property (slug)")
    .eq("id", domandaId)
    .maybeSingle();
  if (data?.property?.slug) updateTag(`immobile:${data.property.slug}`);
}

/** Salva (o corregge) la risposta: da qui in poi la guida la usa con chi fa la stessa domanda. */
export async function rispondiDomanda(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const t = (await pannelloIn()).t.azioni;
  const id = campo(fd, "domanda");
  const risposta = campo(fd, "risposta");
  if (!risposta) return errore(t.scriviRisposta);
  if (risposta.length > 1000) return errore(t.rispostaLunga);

  const { data, error } = await supabase
    .from("question")
    .update({
      status: "risposta",
      answer: risposta,
      answered_by: agente.nome,
      answered_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[pannello] risposta domanda:", error.message);
    return errore(t.nonSalvata);
  }
  await aggiornaGuida(supabase, id);
  refresh();
  return fatto(t.rispostaSalvata);
}

/** Toglie la domanda dall'elenco (e la risposta dalla guida, se c'era). */
export async function ignoraDomanda(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const t = (await pannelloIn()).t.azioni;
  const id = campo(fd, "domanda");
  const { data, error } = await supabase
    .from("question")
    .update({ status: "ignorata", answer: null, answered_by: null, answered_at: null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[pannello] ignora domanda:", error.message);
    return errore(t.nonRiuscito);
  }
  await aggiornaGuida(supabase, id);
  refresh();
  return fatto(t.tolta);
}
