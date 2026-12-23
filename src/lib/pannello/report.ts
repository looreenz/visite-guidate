import "server-only";
import { ARGOMENTI, type Argomento } from "@/lib/argomenti";
import type { Lingua } from "@/lib/i18n/lingue";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { testo } from "@/lib/pannello/testi";
import { giornoEOra, istanteVisita } from "@/lib/visita";

/** I periodi del report, in giorni. Non più di un anno: i contatti si cancellano dopo 12 mesi. */
export const PERIODI = [7, 30, 90, 365] as const;
export type Periodo = (typeof PERIODI)[number];

export function periodoDa(v: unknown): Periodo {
  return PERIODI.find((p) => String(p) === v) ?? 30;
}

/**
 * I numeri di un immobile per il proprietario, letti con la sessione dell'agente (RLS). Dei
 * compratori escono solo conteggi: niente nomi, recapiti o messaggi. null se l'immobile non c'è.
 */
export async function datiReport(id: string, periodo: Periodo, lingua: Lingua) {
  const { supabase, agente } = await agenteCorrente();
  const adesso = new Date();
  const al = giornoEOra(adesso).giorno;
  // Oggi compreso. Mezzogiorno UTC: sottraendo giorni non si inciampa nell'ora legale.
  const dal = new Date(Date.parse(`${al}T12:00:00Z`) - (periodo - 1) * 86_400_000).toISOString().slice(0, 10);
  const inizio = istanteVisita(dal, "00:00")!.toISOString();

  const contaLead = () =>
    supabase.from("lead").select("id", { count: "exact", head: true }).eq("property_id", id);
  const [immobile, statistiche, contatti, fatte, inProgramma, daConfermare, domande] = await Promise.all([
    supabase.from("property").select("id, title, locality").eq("id", id).maybeSingle(),
    supabase.rpc("statistiche_immobile", { p_property_id: id, p_from: dal }),
    contaLead().gte("created_at", inizio),
    contaLead().eq("visit_status", "confermata").gte("visit_at", inizio).lte("visit_at", adesso.toISOString()),
    contaLead().eq("visit_status", "confermata").gt("visit_at", adesso.toISOString()),
    contaLead().eq("visit_status", "da_confermare").gt("visit_at", adesso.toISOString()),
    supabase
      .from("question")
      .select("id, text")
      .eq("property_id", id)
      .eq("status", "aperta")
      .gte("last_asked_at", inizio)
      .order("times_asked", { ascending: false })
      .limit(8),
  ]);
  for (const r of [immobile, statistiche, contatti, fatte, inProgramma, daConfermare, domande]) {
    if (r.error) throw r.error;
  }
  if (!immobile.data) return null;

  const righe = statistiche.data ?? [];
  const totale = (cosa: string) => righe.find((r) => r.kind === cosa)?.total ?? 0;
  const argomenti = ARGOMENTI.map((a): { argomento: Argomento; totale: number } => ({ argomento: a, totale: totale(a) }))
    .filter((a) => a.totale > 0)
    // «Altro» resta in fondo, anche se è il più numeroso.
    .sort((a, b) => Number(a.argomento === "altro") - Number(b.argomento === "altro") || b.totale - a.totale);
  const primoGiorno = righe.map((r) => r.first_day).sort()[0] ?? null;

  return {
    titolo: testo(immobile.data.title, lingua),
    localita: immobile.data.locality,
    agenzia: agente.agenzia,
    logo: agente.logo,
    agente: agente.nome,
    dal,
    al,
    /** Il primo giorno contato, solo se il periodo comincia prima. */
    contateDal: primoGiorno && primoGiorno > dal ? primoGiorno : null,
    visitatori: totale("apertura"),
    domande: argomenti.reduce((somma, a) => somma + a.totale, 0),
    argomenti,
    contatti: contatti.count ?? 0,
    visite: { fatte: fatte.count ?? 0, inProgramma: inProgramma.count ?? 0, daConfermare: daConfermare.count ?? 0 },
    senzaRisposta: (domande.data ?? []).map((q) => ({ id: q.id, testo: q.text })),
  };
}

export type DatiReport = NonNullable<Awaited<ReturnType<typeof datiReport>>>;
