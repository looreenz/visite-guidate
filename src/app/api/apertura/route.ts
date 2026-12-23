import { after } from "next/server";
import { getImmobile } from "@/lib/immobile";
import { impronta, verifica } from "@/lib/limiti";
import { contaApertura } from "@/lib/statistiche";

/** La pagina dell'immobile avvisa che è stata aperta: è statica, quindi lo fa dal browser. */
export async function POST(req: Request) {
  const corpo: unknown = await req.json().catch(() => null);
  const slug = corpo && typeof corpo === "object" && "slug" in corpo ? corpo.slug : null;
  if (typeof slug !== "string") return new Response(null, { status: 400 });

  const limite = await verifica([["aperturaIp", impronta(req.headers)]]);
  if (!limite.ok) return new Response(null, { status: 429 });
  const immobile = await getImmobile(slug);
  if (!immobile) return new Response(null, { status: 404 });
  after(() => contaApertura(req, immobile.id));
  return new Response(null, { status: 204 });
}
