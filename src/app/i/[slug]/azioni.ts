"use server";

import { headers } from "next/headers";
import { Resend } from "resend";
import { z } from "zod";
import {
  OPZIONI_MUTUO,
  OPZIONI_TEMPI,
  leggiBudget,
  testoConsenso,
  type EsitoContatto,
} from "@/lib/contatto";
import { calcolaInteresse } from "@/lib/interesse";
import { impronta, traQuanto, verifica } from "@/lib/limiti";
import { supabaseServer } from "@/lib/supabase/server";

const facoltativo = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null)
    .nullable()
    .catch(null);

const Contatto = z.object({
  slug: z.string().min(1).max(100),
  // Slug dell'agente che ha condiviso il link (?da=). Se non è valido vale l'agente dell'immobile.
  da: z.string().max(60).regex(/^[a-z0-9-]+$/).nullable().catch(null),
  nome: z.string().trim().min(1, "Scrivi il tuo nome").max(120),
  telefono: facoltativo(40),
  email: z
    .union([z.literal(""), z.email("Controlla l'indirizzo email")])
    .transform((v) => v || null),
  messaggio: facoltativo(1000),
  budget: z.string().max(20).transform(leggiBudget).catch(null),
  mutuo: z.enum(OPZIONI_MUTUO.map((o) => o.valore)).nullable().catch(null),
  tempi: z.enum(OPZIONI_TEMPI.map((o) => o.valore)).nullable().catch(null),
  vendita: z.enum(["si", "no"]).nullable().catch(null),
  consenso: z.literal("on", { error: "Serve il consenso per inviare i dati" }),
  // Campo nascosto: le persone non lo vedono, i bot che riempiono tutto sì.
  sito: z.string().max(0).optional(),
});

const ETICHETTE_MUTUO = Object.fromEntries(OPZIONI_MUTUO.map((o) => [o.valore, o.etichetta]));
const ETICHETTE_TEMPI = Object.fromEntries(OPZIONI_TEMPI.map((o) => [o.valore, o.etichetta]));

const CAMPI_MODULO = [
  "nome", "telefono", "email", "messaggio", "budget", "mutuo", "tempi", "vendita", "consenso",
] as const;

function stringa(fd: FormData, k: string): string {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
}

/**
 * Salva il contatto lasciato dal visitatore e lo manda per email all'agente.
 * Il contatto resta salvato anche se l'email non parte: email_sent_at resta vuoto.
 */
export async function inviaContatto(
  _prima: EsitoContatto,
  fd: FormData,
): Promise<EsitoContatto> {
  const letto = Contatto.safeParse({
    slug: stringa(fd, "slug"),
    da: stringa(fd, "da") || null,
    nome: stringa(fd, "nome"),
    telefono: stringa(fd, "telefono"),
    email: stringa(fd, "email"),
    messaggio: stringa(fd, "messaggio"),
    budget: stringa(fd, "budget"),
    mutuo: stringa(fd, "mutuo") || null,
    tempi: stringa(fd, "tempi") || null,
    vendita: stringa(fd, "vendita") || null,
    consenso: fd.get("consenso"),
    sito: stringa(fd, "sito"),
  });

  const valori = Object.fromEntries(
    CAMPI_MODULO.map((k) => [k, stringa(fd, k)]),
  );
  const campi: Extract<EsitoContatto, { stato: "errore" }>["campi"] = {};
  if (!valori.telefono.trim() && !valori.email.trim()) {
    campi.recapito = "Lascia almeno un telefono o un'email";
  }
  if (!letto.success) {
    for (const p of letto.error.issues) {
      const k = p.path[0];
      if (k === "nome" || k === "email" || k === "consenso") campi[k] ??= p.message;
    }
  }
  if (!letto.success || campi.recapito) {
    return { stato: "errore", messaggio: "Controlla i campi segnati.", campi, valori };
  }
  const c = letto.data;

  const limite = await verifica([
    ["contattoIp", impronta(await headers())],
    ["contattoImmobile", c.slug],
  ]);
  if (!limite.ok) {
    console.warn(`[limiti] contatto bloccato da ${limite.nome} su ${c.slug}`);
    return {
      stato: "errore",
      messaggio:
        limite.nome === "contattoIp"
          ? `Hai già inviato diverse richieste. Riprova ${traQuanto(limite.riprovaTraSecondi)}, oppure aspetta che l'agente ti ricontatti.`
          : "In questo momento non riusciamo a ricevere altre richieste per questo immobile. Riprova più tardi.",
      valori,
    };
  }

  const db = supabaseServer();
  const { data: immobile, error: erroreImmobile } = await db
    .from("property")
    .select("id, agency_id, title, locality, agency (name, alert_email), agent (id, name, email), fact_sheet (price_amount, price_currency)")
    .eq("slug", c.slug)
    .eq("status", "online")
    .maybeSingle();
  if (erroreImmobile) throw erroreImmobile;
  if (!immobile || !immobile.agency) {
    return { stato: "errore", messaggio: "Questo immobile non è più disponibile.", valori };
  }

  // L'agente del link, solo se è della stessa agenzia dell'immobile.
  let agente = immobile.agent;
  if (c.da) {
    const { data: delLink, error: erroreAgente } = await db
      .from("agent")
      .select("id, name, email")
      .eq("agency_id", immobile.agency_id)
      .eq("slug", c.da)
      .maybeSingle();
    if (erroreAgente) console.error("[contatto] agente del link", erroreAgente);
    if (delLink) agente = delLink;
  }

  const { data: lead, error } = await db
    .from("lead")
    .insert({
      property_id: immobile.id,
      agency_id: immobile.agency_id,
      agent_id: agente?.id ?? null,
      name: c.nome,
      phone: c.telefono,
      email: c.email,
      message: c.messaggio,
      budget_max: c.budget,
      mortgage: c.mutuo,
      timing: c.tempi,
      must_sell: c.vendita == null ? null : c.vendita === "si",
      consent_at: new Date().toISOString(),
      consent_text: testoConsenso(immobile.agency.name),
    })
    .select("id")
    .single();
  if (error) {
    console.error("[contatto] salvataggio non riuscito", error);
    return {
      stato: "errore",
      messaggio: "Non siamo riusciti a inviare i dati. Riprova tra poco.",
      valori,
    };
  }

  const destinatario = agente?.email || immobile.agency.alert_email;
  const titolo =
    (immobile.title as Record<string, string> | null)?.it ?? "Immobile";
  const scheda = immobile.fact_sheet[0] ?? null;
  await mandaEmail({
    leadId: lead.id,
    a: destinatario,
    agente: agente?.name ?? "",
    immobile: `${titolo} · ${immobile.locality}`,
    valuta: scheda?.price_currency ?? "",
    prezzo: scheda ? Number(scheda.price_amount) : null,
    contatto: c,
  });

  return { stato: "inviato" };
}

async function mandaEmail({
  leadId,
  a,
  agente,
  immobile,
  valuta,
  prezzo,
  contatto: c,
}: {
  leadId: string;
  a: string | null | undefined;
  agente: string;
  immobile: string;
  valuta: string;
  prezzo: number | null;
  contatto: z.infer<typeof Contatto>;
}) {
  const chiave = process.env.RESEND_API_KEY;
  if (!chiave || !a) {
    console.warn(
      `[contatto] ${leadId} salvato senza email: ${!chiave ? "manca RESEND_API_KEY" : "l'agente non ha un'email"}`,
    );
    return;
  }

  const interesse = calcolaInteresse(
    {
      budget_max: c.budget,
      mortgage: c.mutuo,
      timing: c.tempi,
      must_sell: c.vendita == null ? null : c.vendita === "si",
    },
    prezzo,
  );
  const righe: [string, string | null][] = [
    ["Interesse", `${interesse.etichetta}: ${interesse.perche}`],
    ["Nome", c.nome],
    ["Telefono", c.telefono],
    ["Email", c.email],
    ["Messaggio", c.messaggio],
    ["Budget massimo", c.budget ? `${valuta} ${new Intl.NumberFormat("de-CH").format(c.budget)}`.trim() : null],
    ["Mutuo", c.mutuo && ETICHETTE_MUTUO[c.mutuo]],
    ["Tempi", c.tempi && ETICHETTE_TEMPI[c.tempi]],
    ["Deve prima vendere casa", c.vendita && (c.vendita === "si" ? "Sì" : "No")],
  ];
  const presenti = righe.filter((r): r is [string, string] => !!r[1]);
  const testo = [
    `Ciao ${agente},`,
    "",
    `qualcuno ha lasciato i suoi dati dalla pagina di ${immobile}.`,
    "",
    ...presenti.map(([k, v]) => `${k}: ${v}`),
    "",
    "Ha dato il consenso a essere ricontattato su questo immobile.",
  ].join("\n");
  const html = `<p>Ciao ${esc(agente)},</p>
<p>qualcuno ha lasciato i suoi dati dalla pagina di <strong>${esc(immobile)}</strong>.</p>
<table cellpadding="4" style="border-collapse:collapse">${presenti
    .map(
      ([k, v]) =>
        `<tr><td style="color:#57534e;vertical-align:top">${esc(k)}</td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("")}</table>
<p style="color:#57534e">Ha dato il consenso a essere ricontattato su questo immobile.</p>`;

  const { error } = await new Resend(chiave).emails
    .send({
    from: process.env.EMAIL_MITTENTE || "Visite guidate <onboarding@resend.dev>",
    to: a,
    // Il nome dell'agente nell'oggetto permette di filtrare e inoltrare le email per persona.
    subject: `Nuovo contatto per ${agente || "l'agenzia"}: ${c.nome}, ${immobile}`,
    text: testo,
    html,
    ...(c.email ? { replyTo: c.email } : {}),
    })
    .catch((e: unknown) => ({ error: e }));
  if (error) {
    console.error(`[contatto] ${leadId} salvato, email non partita`, error);
    return;
  }
  const { error: erroreAggiornamento } = await supabaseServer()
    .from("lead")
    .update({ email_sent_at: new Date().toISOString() })
    .eq("id", leadId);
  if (erroreAggiornamento) console.error("[contatto] email_sent_at", erroreAggiornamento);
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
