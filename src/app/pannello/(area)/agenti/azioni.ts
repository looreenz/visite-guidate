"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { campo, errore, fatto, type Esito } from "@/lib/pannello/esito";
import type { TestiPannello } from "@/lib/i18n/pannello";
import { pannelloIn } from "@/lib/pannello/lingua";
import { numeroInternazionale } from "@/lib/whatsapp";
import { FORMATO_SLUG, slugDa } from "@/lib/pannello/testi";

const GIA_USATO = "23505";
const IN_USO = "23503";

function leggiAgente(fd: FormData, t: TestiPannello["azioni"]) {
  const nome = campo(fd, "nome");
  const email = campo(fd, "email").toLowerCase();
  const telefono = campo(fd, "telefono");
  const scritto = campo(fd, "whatsapp");
  const whatsapp = scritto ? numeroInternazionale(scritto) : null;
  const slug = campo(fd, "slug") || slugDa(nome);
  const ruolo = campo(fd, "ruolo") === "owner" ? "owner" : "agent";
  if (!nome || nome.length > 80) return { errore: t.nomeAgente } as const;
  if (email && !z.email().safeParse(email).success) return { errore: t.controllaEmail } as const;
  if (telefono.length > 40) return { errore: t.telefonoLungo } as const;
  if (scritto && !whatsapp) return { errore: t.controllaWhatsapp } as const;
  if (!FORMATO_SLUG.test(slug) || slug.length > 40) {
    return { errore: t.nomeLink } as const;
  }
  return {
    valori: { name: nome, email: email || null, phone: telefono || null, whatsapp, slug, role: ruolo },
  } as const;
}

export async function aggiungiAgente(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const t = (await pannelloIn()).t.azioni;
  if (!agente.titolare) return errore(t.soloTitolareAggiunge);
  const letto = leggiAgente(fd, t);
  if ("errore" in letto) return errore(letto.errore!);

  const { error } = await supabase
    .from("agent")
    .insert({ ...letto.valori, agency_id: agente.agenziaId });
  if (error?.code === GIA_USATO) return errore(t.nomeLinkUsato);
  if (error) {
    console.error("[pannello] nuovo agente:", error.message);
    return errore(t.agenteNonAggiunto);
  }
  refresh();
  return fatto(t.agenteAggiunto);
}

export async function salvaAgente(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const tp = (await pannelloIn()).t;
  const t = tp.azioni;
  if (!agente.titolare) return errore(t.soloTitolareModifica);
  const id = campo(fd, "agente");
  const letto = leggiAgente(fd, t);
  if ("errore" in letto) return errore(letto.errore!);
  if (id === agente.id && letto.valori.role !== "owner") {
    return errore(t.nonTitolareTe);
  }

  const { error } = await supabase.from("agent").update(letto.valori).eq("id", id);
  if (error?.code === GIA_USATO) return errore(t.nomeLinkUsato);
  if (error) return errore(t.nonSalvato);
  refresh();
  return fatto(tp.comune.salvato);
}

export async function eliminaAgente(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  const t = (await pannelloIn()).t.azioni;
  if (!agente.titolare) return errore(t.soloTitolareToglie);
  const id = campo(fd, "agente");
  if (id === agente.id) return errore(t.nonTe);

  const { error, count } = await supabase.from("agent").delete({ count: "exact" }).eq("id", id);
  if (error?.code === IN_USO) {
    return errore(t.segueImmobili);
  }
  if (error || !count) return errore(t.nonTolto);
  refresh();
  return fatto(t.agenteTolto);
}
