"use server";

import { refresh } from "next/cache";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { STATI_CONTATTO } from "@/lib/pannello/contatti";
import { campo, errore, fatto, type Esito } from "@/lib/pannello/esito";
import { pannelloIn } from "@/lib/pannello/lingua";
import { visitaPossibile } from "@/lib/visita";

/** Cambia lo stato di un contatto (nuovo, contattato, chiuso). RLS limita all'agenzia dell'utente. */
export async function cambiaStatoContatto(id: string, stato: string): Promise<boolean> {
  if (!(STATI_CONTATTO as readonly string[]).includes(stato)) return false;
  const { supabase } = await agenteCorrente();
  const { data, error } = await supabase
    .from("lead")
    .update({ status: stato })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[pannello] stato contatto:", error.message);
    return false;
  }
  refresh();
  return true;
}

/**
 * Conferma la visita nel giorno e ora indicati (quelli proposti, o altri concordati). Il
 * contatto passa da «nuovo» a «contattato»: non è più tra quelli da richiamare.
 */
export async function confermaVisita(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t } = await pannelloIn();
  const id = campo(fd, "contatto");
  const quando = visitaPossibile(campo(fd, "giorno"), campo(fd, "ora"));
  if (!quando) return errore(t.visita.orarioNonValido);

  // Solo chi ha chiesto una visita ne ha una da confermare.
  const { data, error } = await supabase
    .from("lead")
    .update({ visit_at: quando.toISOString(), visit_status: "confermata" })
    .eq("id", id)
    .not("visit_at", "is", null)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[pannello] conferma visita:", error.message);
    return errore(t.azioni.nonSalvato);
  }
  const { error: erroreStato } = await supabase
    .from("lead")
    .update({ status: "contattato" })
    .eq("id", id)
    .eq("status", "nuovo");
  if (erroreStato) console.error("[pannello] stato dopo la conferma:", erroreStato.message);
  refresh();
  return fatto(t.visita.confermata);
}

export async function annullaVisita(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase } = await agenteCorrente();
  const { t } = await pannelloIn();
  const { data, error } = await supabase
    .from("lead")
    .update({ visit_status: "annullata" })
    .eq("id", campo(fd, "contatto"))
    .not("visit_at", "is", null)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[pannello] annulla visita:", error.message);
    return errore(t.azioni.nonSalvato);
  }
  refresh();
  return fatto(t.visita.annullata);
}
