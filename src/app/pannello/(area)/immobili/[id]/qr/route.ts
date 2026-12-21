import type { NextRequest } from "next/server";
import { datiCondivisione, qrPng, qrSvg } from "@/lib/pannello/condivisione";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * QR code del link pubblico, da scaricare: ?formato=png|svg, ?da= per l'agente che presenta.
 * Con ?scarica=no lo mostra nella pagina invece di scaricarlo (anteprima nel pannello).
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/pannello/immobili/[id]/qr">) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return new Response("Non trovato", { status: 404 });
  const q = request.nextUrl.searchParams;
  const dati = await datiCondivisione(id, q.get("da"), "it");
  if (!dati) return new Response("Non trovato", { status: 404 });

  const svg = q.get("formato") === "svg";
  const nomeFile = `qr-${dati.slug}${q.get("da") ? `-${q.get("da")!.replace(/[^a-z0-9-]/g, "")}` : ""}.${svg ? "svg" : "png"}`;
  const intestazioni = {
    "Content-Type": svg ? "image/svg+xml" : "image/png",
    "Content-Disposition": `${q.get("scarica") === "no" ? "inline" : "attachment"}; filename="${nomeFile}"`,
    "Cache-Control": "private, no-store",
  };
  const corpo = svg ? await qrSvg(dati.link) : new Uint8Array(await qrPng(dati.link));
  return new Response(corpo, { headers: intestazioni });
}
