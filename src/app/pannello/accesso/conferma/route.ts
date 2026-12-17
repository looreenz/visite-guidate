import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseUtente } from "@/lib/supabase/sessione";

/**
 * Arrivo dal link nell'email. Accetta sia il codice PKCE (?code=, modello email standard di
 * Supabase) sia ?token_hash=&type= (se il modello email viene cambiato). Poi collega
 * l'utente all'agente con la stessa email e apre il pannello.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type") as EmailOtpType | null;
  const vaiA = (percorso: string) => NextResponse.redirect(new URL(percorso, url.origin));

  const supabase = await supabaseUtente();
  let riuscito = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) console.error("[accesso] codice non valido:", error.message);
    riuscito = !error;
  } else if (tokenHash && tipo) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo });
    if (error) console.error("[accesso] link non valido:", error.message);
    riuscito = !error;
  }
  if (!riuscito) return vaiA("/pannello/accesso?errore=link");

  const { data: agente, error } = await supabase.rpc("collega_agente");
  if (error) throw error;
  if (!agente) {
    await supabase.auth.signOut();
    return vaiA("/pannello/accesso?errore=nessun-agente");
  }
  return vaiA("/pannello");
}
