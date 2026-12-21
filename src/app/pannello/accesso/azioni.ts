"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { impronta, improntaEmail, traQuanto, verifica } from "@/lib/limiti";
import { campo, errore, fatto, type Esito } from "@/lib/pannello/esito";
import { pannelloIn } from "@/lib/pannello/lingua";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseUtente } from "@/lib/supabase/sessione";

/** Indirizzo del sito da cui arriva la richiesta, per il link nell'email. */
async function origine(): Promise<string> {
  const h = await headers();
  const o = h.get("origin");
  if (o) return o;
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protocollo = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocollo}://${host}`;
}

/**
 * Manda il link di accesso, solo se l'email è di un agente (accesso su invito). La risposta
 * è la stessa in ogni caso, così il modulo non dice quali email sono registrate.
 */
export async function inviaLinkAccesso(_prima: Esito, fd: FormData): Promise<Esito> {
  const { lingua, t: tutti } = await pannelloIn();
  const t = tutti.accesso;
  const letta = z.email().max(254).safeParse(campo(fd, "email").toLowerCase());
  if (!letta.success) return errore(t.controllaEmail);
  const email = letta.data;

  // Prima del controllo sull'email: anche chi prova indirizzi a caso viene fermato.
  const limite = await verifica([
    ["accessoIp", impronta(await headers())],
    ["accessoEmail", improntaEmail(email)],
  ]);
  if (!limite.ok) {
    return errore(t.troppi(traQuanto(limite.riprovaTraSecondi, lingua)));
  }

  const { data: agenti, error } = await supabaseServer()
    .from("agent")
    .select("id")
    .ilike("email", email.replace(/[\\%_]/g, "\\$&"))
    .limit(1);
  if (error) throw error;
  if (agenti.length === 0) return fatto(t.inviato);

  const supabase = await supabaseUtente();
  const { error: invio } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${await origine()}/pannello/accesso/conferma`,
    },
  });
  if (invio) {
    console.error("[accesso] invio link non riuscito:", invio.status, invio.message);
    if (invio.status === 429) {
      return errore(t.troppiMinuti);
    }
    return errore(t.nonInviata);
  }
  return fatto(t.inviato);
}

export async function esci() {
  const supabase = await supabaseUtente();
  await supabase.auth.signOut();
  redirect("/pannello/accesso");
}
