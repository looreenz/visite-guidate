"use server";

import { headers } from "next/headers";
import { Resend } from "resend";
import { z } from "zod";
import { impronta, traQuanto, verifica } from "@/lib/limiti";
import type { CampoProva, EsitoProva } from "@/lib/prova";
import { linguaO, NOMI_LINGUE } from "@/lib/i18n/lingue";
import { testiLanding } from "@/lib/i18n/landing";

const facoltativo = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null)
    .catch(null);

const Richiesta = z.object({
  // I messaggi d'errore si prendono dai testi nella lingua della pagina.
  nome: z.string().trim().min(1).max(120),
  agenzia: z.string().trim().min(1).max(160),
  email: z.email().max(254),
  telefono: facoltativo(40),
  localita: facoltativo(120),
  messaggio: facoltativo(1000),
  // Campo nascosto: le persone non lo vedono, i bot che riempiono tutto sì.
  sito: z.string().max(0).optional(),
});

const CAMPI: CampoProva[] = ["nome", "agenzia", "email", "telefono", "localita", "messaggio"];

function stringa(fd: FormData, k: string): string {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
}

/**
 * Richiesta di prova lasciata da un'agenzia sulla pagina principale. Non si salva nel
 * database: parte solo un'email a EMAIL_RICHIESTE (per ora la casella di Lorenzo).
 */
export async function inviaRichiestaProva(
  _prima: EsitoProva,
  fd: FormData,
): Promise<EsitoProva> {
  const lingua = linguaO(stringa(fd, "lingua"));
  const t = testiLanding(lingua).modulo;
  const valori = Object.fromEntries(CAMPI.map((k) => [k, stringa(fd, k)]));
  const letto = Richiesta.safeParse({ ...valori, sito: stringa(fd, "sito") });

  if (!letto.success) {
    const campi: Partial<Record<CampoProva, string>> = {};
    for (const p of letto.error.issues) {
      const k = p.path[0] as CampoProva;
      if (k === "nome") campi.nome ??= t.erroreNome;
      if (k === "agenzia") campi.agenzia ??= t.erroreAgenzia;
      if (k === "email") campi.email ??= t.erroreEmail;
    }
    // Il bot che riempie il campo nascosto riceve un "inviato" e non insiste.
    if (!Object.keys(campi).length) return { stato: "inviato" };
    return { stato: "errore", messaggio: t.controllaCampi, campi, valori };
  }
  const r = letto.data;

  const limite = await verifica([["provaIp", impronta(await headers())]]);
  if (!limite.ok) {
    return {
      stato: "errore",
      messaggio: t.troppe(traQuanto(limite.riprovaTraSecondi, lingua)),
      valori,
    };
  }

  const chiave = process.env.RESEND_API_KEY;
  const a = process.env.EMAIL_RICHIESTE;
  if (!chiave || !a) {
    console.error(
      `[prova] richiesta di ${r.agenzia} persa: manca ${!chiave ? "RESEND_API_KEY" : "EMAIL_RICHIESTE"}`,
    );
    return errorePerso(valori, t.persa);
  }

  const righe: [string, string | null][] = [
    ["Nome", r.nome],
    ["Agenzia", r.agenzia],
    ["Email", r.email],
    ["Telefono", r.telefono],
    ["Zona", r.localita],
    ["Messaggio", r.messaggio],
    ["Lingua della pagina", lingua === "it" ? null : NOMI_LINGUE[lingua]],
  ];
  const presenti = righe.filter((x): x is [string, string] => !!x[1]);
  const testo = [
    "Nuova richiesta dalla pagina per le agenzie:",
    "",
    ...presenti.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");
  const html = `<p>Nuova richiesta dalla pagina per le agenzie:</p>
<table cellpadding="4" style="border-collapse:collapse">${presenti
    .map(
      ([k, v]) =>
        `<tr><td style="color:#57534e;vertical-align:top">${esc(k)}</td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("")}</table>`;

  const { error } = await new Resend(chiave).emails
    .send({
      from: process.env.EMAIL_MITTENTE || "Visite guidate <onboarding@resend.dev>",
      to: a,
      subject: `Richiesta di prova: ${r.agenzia} (${r.nome})`,
      text: testo,
      html,
      replyTo: r.email,
    })
    .catch((e: unknown) => ({ error: e }));
  if (error) {
    console.error(`[prova] email per ${r.agenzia} non partita`, error);
    return errorePerso(valori, t.persa);
  }
  return { stato: "inviato" };
}

function errorePerso(valori: Record<string, string>, messaggio: string): EsitoProva {
  return {
    stato: "errore",
    messaggio,
    valori,
  };
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
