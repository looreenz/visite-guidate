"use server";

import { refresh } from "next/cache";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { STATI_CONTATTO } from "@/lib/pannello/contatti";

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
