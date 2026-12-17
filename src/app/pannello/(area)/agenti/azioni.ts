"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { agenteCorrente } from "@/lib/pannello/accesso";
import { campo, errore, fatto, type Esito } from "@/lib/pannello/esito";
import { FORMATO_SLUG, slugDa } from "@/lib/pannello/testi";

const GIA_USATO = "23505";
const IN_USO = "23503";

function leggiAgente(fd: FormData) {
  const nome = campo(fd, "nome");
  const email = campo(fd, "email").toLowerCase();
  const telefono = campo(fd, "telefono");
  const slug = campo(fd, "slug") || slugDa(nome);
  const ruolo = campo(fd, "ruolo") === "owner" ? "owner" : "agent";
  if (!nome || nome.length > 80) return { errore: "Scrivi il nome dell'agente." } as const;
  if (email && !z.email().safeParse(email).success) return { errore: "Controlla l'email." } as const;
  if (telefono.length > 40) return { errore: "Telefono troppo lungo." } as const;
  if (!FORMATO_SLUG.test(slug) || slug.length > 40) {
    return { errore: "Nome nel link: solo lettere minuscole, numeri e trattini." } as const;
  }
  return {
    valori: { name: nome, email: email || null, phone: telefono || null, slug, role: ruolo },
  } as const;
}

export async function aggiungiAgente(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  if (!agente.titolare) return errore("Solo il titolare dell'agenzia aggiunge agenti.");
  const letto = leggiAgente(fd);
  if ("errore" in letto) return errore(letto.errore!);

  const { error } = await supabase
    .from("agent")
    .insert({ ...letto.valori, agency_id: agente.agenziaId });
  if (error?.code === GIA_USATO) return errore("Nome nel link già usato da un altro agente.");
  if (error) {
    console.error("[pannello] nuovo agente:", error.message);
    return errore("Agente non aggiunto, riprova.");
  }
  refresh();
  return fatto("Agente aggiunto. Ora può entrare nel pannello con la sua email.");
}

export async function salvaAgente(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  if (!agente.titolare) return errore("Solo il titolare dell'agenzia modifica gli agenti.");
  const id = campo(fd, "agente");
  const letto = leggiAgente(fd);
  if ("errore" in letto) return errore(letto.errore!);
  if (id === agente.id && letto.valori.role !== "owner") {
    return errore("Non puoi togliere a te stesso il ruolo di titolare.");
  }

  const { error } = await supabase.from("agent").update(letto.valori).eq("id", id);
  if (error?.code === GIA_USATO) return errore("Nome nel link già usato da un altro agente.");
  if (error) return errore("Non salvato, riprova.");
  refresh();
  return fatto();
}

export async function eliminaAgente(_prima: Esito, fd: FormData): Promise<Esito> {
  const { supabase, agente } = await agenteCorrente();
  if (!agente.titolare) return errore("Solo il titolare dell'agenzia toglie agenti.");
  const id = campo(fd, "agente");
  if (id === agente.id) return errore("Non puoi togliere te stesso.");

  const { error, count } = await supabase.from("agent").delete({ count: "exact" }).eq("id", id);
  if (error?.code === IN_USO) {
    return errore("Segue ancora degli immobili: prima assegnali a un altro agente.");
  }
  if (error || !count) return errore("Non tolto, riprova.");
  refresh();
  return fatto("Agente tolto");
}
