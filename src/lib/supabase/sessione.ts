import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";

export function configSessione() {
  const url = process.env.SUPABASE_URL;
  const chiave = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chiave) {
    throw new Error(
      "Mancano SUPABASE_URL o SUPABASE_PUBLISHABLE_KEY: vedi .env.example e il README.",
    );
  }
  return { url, chiave };
}

/**
 * Client Supabase dell'utente del pannello: usa la chiave pubblicabile e la sessione nei
 * cookie, quindi passa dalle policy RLS e vede solo i dati della sua agenzia.
 */
export async function supabaseUtente() {
  // Prima i cookie: così la build non prerenderizza niente da qui (neanche l'errore di
  // configurazione) e il client, che legge l'ora per la scadenza del token, gira a ogni richiesta.
  const archivio = await cookies();
  await io();
  const { url, chiave } = configSessione();
  return createServerClient<Database>(url, chiave, {
    cookies: {
      getAll: () => archivio.getAll(),
      setAll: (daImpostare) => {
        try {
          for (const { name, value, options } of daImpostare) {
            archivio.set(name, value, options);
          }
        } catch {
          // Nei Server Components i cookie non si possono scrivere: li rinnova il proxy.
        }
      },
    },
  });
}
