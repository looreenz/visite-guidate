import "server-only";

import { userAgent } from "next/server";
import { argomentoDi, type Argomento } from "./argomenti";
import { primaVoltaOggi } from "./limiti";
import { supabaseServer } from "./supabase/server";

/**
 * Conteggi per il report al proprietario (tabella property_stat): aperture della guida e
 * argomenti delle domande, per giorno. Un errore qui non deve mai disturbare il visitatore.
 */

/**
 * Restano fuori i bot, le anteprime di Vercel (usano lo stesso database) e chi ha la sessione
 * del pannello aperta: l'agente che prova la sua guida non è un visitatore.
 */
function daContare(req: Request): boolean {
  if (process.env.VERCEL_ENV === "preview") return false;
  if (/(?:^|;\s*)sb-[^=;]*-auth-token/.test(req.headers.get("cookie") ?? "")) return false;
  return !userAgent(req).isBot;
}

async function conta(immobileId: string, cosa: "apertura" | Argomento) {
  const { error } = await supabaseServer().rpc("conta_statistica", { p_property_id: immobileId, p_kind: cosa });
  if (error) console.error(`[statistiche] ${cosa}:`, error.message);
}

/** Una persona che apre la guida: vale una volta al giorno per immobile. */
export async function contaApertura(req: Request, immobileId: string) {
  if (!daContare(req)) return;
  if (await primaVoltaOggi(req.headers, immobileId)) await conta(immobileId, "apertura");
}

/** Una domanda in chat: si salva solo l'argomento. */
export async function contaDomanda(req: Request, immobileId: string, messaggio: string) {
  if (!daContare(req)) return;
  const argomento = argomentoDi(messaggio);
  if (argomento) await conta(immobileId, argomento);
}
