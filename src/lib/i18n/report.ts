import type { Argomento } from "@/lib/argomenti";
import type { Lingua } from "./lingue";

/**
 * Testi del report che l'agente manda al proprietario della casa. La lingua si sceglie a parte
 * da quella del pannello: i comandi intorno al foglio stanno in pannello.ts.
 */
const n1 = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`;

export type NumeriMessaggio = { titolo: string; dal: string; al: string; visitatori: number; domande: number; visite: number; agente: string; agenzia: string };

const it = {
  titolo: "Come sta andando la sua casa",
  periodo: (dal: string, al: string) => `Dal ${dal} al ${al}`,
  visitatori: "Persone che hanno aperto la guida",
  domande: "Domande fatte alla guida",
  contatti: "Persone che hanno lasciato i dati",
  visite: "Visite in casa",
  inProgramma: (n: number) => n1(n, "in programma", "in programma"),
  daConfermare: (n: number) => n1(n, "da confermare", "da confermare"),
  cosaChiedono: "Cosa chiedono",
  nessunaDomanda: "In questo periodo nessuno ha ancora fatto domande alla guida.",
  argomenti: {
    prezzo: "Prezzo e trattativa",
    spese: "Spese e tasse",
    spazi: "Spazi e stanze",
    arredi: "Mobili ed elettrodomestici",
    impianti: "Riscaldamento e impianti",
    esterni: "Esterni e posto auto",
    zona: "Zona e dintorni",
    stato: "Stato della casa e lavori",
    tempi: "Disponibilità",
    visita: "Visitare la casa",
    altro: "Altro",
  } as Record<Argomento, string>,
  senzaRisposta: "Domande a cui può aiutarci a rispondere",
  senzaRispostaSpiega: "La guida non aveva questi dati. Se li conosce, ci scriva: da quel momento la guida risponderà da sola.",
  commento: "Il nostro commento",
  comeContiamo:
    "Chi apre la guida più volte nello stesso giorno vale una persona. Le visite sono quelle confermate con l'agenzia. Per rispetto della loro privacy, i nomi dei compratori non compaiono.",
  contateDal: (giorno: string) => `Le aperture e le domande si contano dal ${giorno}.`,
  preparatoDa: (agente: string, agenzia: string, giorno: string) => `Preparato da ${agente}, ${agenzia}, il ${giorno}`,
  oggetto: (titolo: string) => `Aggiornamento su «${titolo}»`,
  messaggio: (d: NumeriMessaggio) =>
    [
      "Buongiorno,",
      "",
      `ecco come sta andando «${d.titolo}» dal ${d.dal} al ${d.al}:`,
      `• ${n1(d.visitatori, "persona ha aperto", "persone hanno aperto")} la guida`,
      `• ${n1(d.domande, "domanda", "domande")} alla guida`,
      `• ${n1(d.visite, "visita", "visite")} in casa`,
      "",
      "In allegato trova il report completo.",
      "",
      "Cordiali saluti,",
      d.agente,
      d.agenzia,
    ].join("\n"),
};

export type TestiReport = typeof it;

const es: TestiReport = {
  titolo: "Cómo va la venta de su casa",
  periodo: (dal, al) => `Del ${dal} al ${al}`,
  visitatori: "Personas que han abierto la guía",
  domande: "Preguntas hechas a la guía",
  contatti: "Personas que han dejado sus datos",
  visite: "Visitas a la casa",
  inProgramma: (n) => n1(n, "programada", "programadas"),
  daConfermare: (n) => `${n} por confirmar`,
  cosaChiedono: "Qué preguntan",
  nessunaDomanda: "En este periodo nadie ha hecho todavía preguntas a la guía.",
  argomenti: {
    prezzo: "Precio y negociación",
    spese: "Gastos e impuestos",
    spazi: "Espacios y estancias",
    arredi: "Muebles y electrodomésticos",
    impianti: "Calefacción e instalaciones",
    esterni: "Exteriores y aparcamiento",
    zona: "Zona y alrededores",
    stato: "Estado de la casa y obras",
    tempi: "Disponibilidad",
    visita: "Visitar la casa",
    altro: "Otros",
  },
  senzaRisposta: "Preguntas que puede ayudarnos a responder",
  senzaRispostaSpiega: "La guía no tenía estos datos. Si los conoce, escríbanos: a partir de entonces la guía responderá sola.",
  commento: "Nuestro comentario",
  comeContiamo:
    "Quien abre la guía varias veces el mismo día cuenta como una persona. Las visitas son las confirmadas con la agencia. Por respeto a su privacidad, no aparecen los nombres de los compradores.",
  contateDal: (giorno) => `Las aperturas y las preguntas se cuentan desde el ${giorno}.`,
  preparatoDa: (agente, agenzia, giorno) => `Preparado por ${agente}, ${agenzia}, el ${giorno}`,
  oggetto: (titolo) => `Novedades sobre «${titolo}»`,
  messaggio: (d) =>
    [
      "Buenos días:",
      "",
      `así va «${d.titolo}» del ${d.dal} al ${d.al}:`,
      `• ${n1(d.visitatori, "persona ha abierto", "personas han abierto")} la guía`,
      `• ${n1(d.domande, "pregunta", "preguntas")} a la guía`,
      `• ${n1(d.visite, "visita", "visitas")} a la casa`,
      "",
      "Le adjunto el informe completo.",
      "",
      "Un saludo,",
      d.agente,
      d.agenzia,
    ].join("\n"),
};

const en: TestiReport = {
  titolo: "How your home is doing",
  periodo: (dal, al) => `From ${dal} to ${al}`,
  visitatori: "People who opened the guide",
  domande: "Questions asked to the guide",
  contatti: "People who left their details",
  visite: "Viewings at the house",
  inProgramma: (n) => `${n} scheduled`,
  daConfermare: (n) => `${n} to be confirmed`,
  cosaChiedono: "What people ask about",
  nessunaDomanda: "Nobody has asked the guide a question in this period yet.",
  argomenti: {
    prezzo: "Price and negotiation",
    spese: "Running costs and taxes",
    spazi: "Space and rooms",
    arredi: "Furniture and appliances",
    impianti: "Heating and utilities",
    esterni: "Outdoor space and parking",
    zona: "Neighbourhood",
    stato: "Condition and works",
    tempi: "Availability",
    visita: "Viewing the house",
    altro: "Other",
  },
  senzaRisposta: "Questions you can help us answer",
  senzaRispostaSpiega: "The guide didn't have these details. If you know them, write to us: from then on it will answer by itself.",
  commento: "Our comment",
  comeContiamo:
    "Someone who opens the guide several times on the same day counts as one person. Viewings are those confirmed with the agency. To respect their privacy, buyers' names are not shown.",
  contateDal: (giorno) => `Opens and questions have been counted since ${giorno}.`,
  preparatoDa: (agente, agenzia, giorno) => `Prepared by ${agente}, ${agenzia}, on ${giorno}`,
  oggetto: (titolo) => `Update on “${titolo}”`,
  messaggio: (d) =>
    [
      "Hello,",
      "",
      `here is how “${d.titolo}” did from ${d.dal} to ${d.al}:`,
      `• ${n1(d.visitatori, "person", "people")} opened the guide`,
      `• ${n1(d.domande, "question", "questions")} to the guide`,
      `• ${n1(d.visite, "viewing", "viewings")} at the house`,
      "",
      "The full report is attached.",
      "",
      "Kind regards,",
      d.agente,
      d.agenzia,
    ].join("\n"),
};

const TESTI: Record<Lingua, TestiReport> = { it, es, en };

export function testiReport(lingua: Lingua): TestiReport {
  return TESTI[lingua];
}
