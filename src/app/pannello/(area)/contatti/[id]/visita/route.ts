import { fileCalendario } from "@/lib/calendario";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { pannelloIn } from "@/lib/pannello/lingua";
import { testo } from "@/lib/pannello/testi";
import type { StatoVisita } from "@/lib/visita";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** La visita di un contatto come file .ics, da aggiungere al calendario. RLS limita all'agenzia. */
export async function GET(_: Request, ctx: RouteContext<"/pannello/contatti/[id]/visita">) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return new Response("Non trovato", { status: 404 });
  const [{ supabase }, { lingua, t }] = await Promise.all([agenteCorrente(), pannelloIn()]);
  const { data: c, error } = await supabase
    .from("lead")
    .select("id, name, phone, email, message, visit_at, visit_status, updated_at, property (title, locality, address)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!c?.visit_at || !c.visit_status || !c.property) return new Response("Non trovato", { status: 404 });

  const stato = c.visit_status as StatoVisita;
  const titolo = t.visita.evento(`${testo(c.property.title, lingua)}, ${c.property.locality}`, c.name);
  const file = fileCalendario({
    id: c.id,
    inizio: new Date(c.visit_at),
    stato,
    titolo: stato === "da_confermare" ? `${t.visita.stati.da_confermare}: ${titolo}` : titolo,
    luogo: [c.property.address, c.property.locality].filter(Boolean).join(", "),
    descrizione: [c.name, c.phone, c.email, c.message].filter(Boolean).join("\n"),
    aggiornata: new Date(c.updated_at),
  });
  return new Response(file, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="visita.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
