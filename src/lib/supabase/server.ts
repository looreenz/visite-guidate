import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

let client: SupabaseClient<Database> | undefined;

/**
 * Client Supabase con la chiave segreta: salta le policy RLS, quindi si usa
 * solo nel codice server e non arriva mai al browser.
 */
export function supabaseServer(): SupabaseClient<Database> {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error(
      "Mancano SUPABASE_URL o SUPABASE_SECRET_KEY: vedi .env.example e il README.",
    );
  }
  client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Bucket privato delle foto: si servono solo con URL firmati a scadenza. */
export const BUCKET_FOTO = "foto";
