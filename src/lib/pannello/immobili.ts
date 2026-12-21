import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TestiPannello } from "@/lib/i18n/pannello";
import { BUCKET_FOTO } from "@/lib/supabase/server";
import { uno } from "./testi";

/** I 5 passi per un immobile pronto, come nel riquadro «Pronto per i compratori». */
export const PASSI_TOTALI = 5;

type PerPassi = {
  overview_approved_at: string | null;
  fact_sheet: { verified_at: string | null } | { verified_at: string | null }[] | null;
  room: { approved_at: string | null }[];
  photo: { is_cover: boolean }[];
};

/** Quanti passi sono fatti e il prossimo da fare (frase che comincia in minuscolo). */
export function passiImmobile(p: PerPassi, t: TestiPannello): { fatti: number; prossimo?: string } {
  const s = uno(p.fact_sheet);
  const passi = [
    { fatto: !!s, testo: t.passi.compila },
    { fatto: !!s?.verified_at, testo: t.passi.verifica },
    { fatto: p.room.some((r) => r.approved_at), testo: t.passi.stanza },
    { fatto: !!p.overview_approved_at, testo: t.passi.presentazione },
    { fatto: p.photo.some((f) => f.is_cover), testo: t.passi.copertina },
  ];
  return { fatti: passi.filter((x) => x.fatto).length, prossimo: passi.find((x) => !x.fatto)?.testo };
}

/**
 * Indirizzi da mostrare per le foto: quelle in public/ (percorso che inizia con /) così come sono,
 * quelle nello Storage con un link firmato valido un'ora.
 */
export async function indirizziFoto(
  supabase: SupabaseClient,
  percorsi: (string | undefined)[],
): Promise<(percorso: string | undefined) => string | undefined> {
  const privati = percorsi.filter((x): x is string => !!x && !x.startsWith("/"));
  const firmati = new Map<string, string>();
  if (privati.length) {
    const { data } = await supabase.storage.from(BUCKET_FOTO).createSignedUrls(privati, 60 * 60);
    for (const f of data ?? []) if (f.path && f.signedUrl) firmati.set(f.path, f.signedUrl);
  }
  return (percorso) => (!percorso ? undefined : percorso.startsWith("/") ? percorso : firmati.get(percorso));
}
