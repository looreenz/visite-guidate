import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { urlLogo } from "@/lib/logo";
import { supabaseUtente } from "@/lib/supabase/sessione";

export type AgenteCorrente = {
  id: string;
  nome: string;
  titolare: boolean;
  agenziaId: string;
  agenzia: string;
  /** Logo dell'agenzia (percorso in public/), se c'è. */
  logo?: string;
};

/**
 * Agente collegato all'utente loggato, con il client Supabase della sua sessione.
 * Senza sessione rimanda al login. Va chiamato in ogni pagina e azione del pannello:
 * l'azione si autorizza da sola, non si fida di quello che arriva dal browser.
 */
export const agenteCorrente = cache(async () => {
  const supabase = await supabaseUtente();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/pannello/accesso");

  const { data, error } = await supabase
    .from("agent")
    .select("id, name, role, agency_id, agency (name, logo_path)")
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data || !data.agency) {
    await supabase.auth.signOut();
    redirect("/pannello/accesso?errore=nessun-agente");
  }

  const agente: AgenteCorrente = {
    id: data.id,
    nome: data.name,
    titolare: data.role === "owner",
    agenziaId: data.agency_id,
    agenzia: data.agency.name,
    logo: urlLogo(data.agency.logo_path),
  };
  return { supabase, agente };
});
