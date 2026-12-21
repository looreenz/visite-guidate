import type { Lingua } from "./lingue";

/**
 * Testi per i compratori che l'agente prepara dal pannello: i fogli con il QR da stampare e
 * la risposta pronta per i contatti dai portali. La lingua si sceglie a parte da quella del
 * pannello (un agente che usa il pannello in italiano può stampare un cartello in inglese).
 */
const it = {
  visitaGuidata: "Visita guidata",
  qrPer: (link: string) => `QR code per ${link}`,
  inquadra: "Inquadra il codice con la fotocamera del telefono",
  spiega: "Foto stanza per stanza e una guida che risponde alle tue domande sulla casa, a qualsiasi ora.",
  tiSegue: (agente: string) => `Ti segue ${agente}`,
  stanzaDi: (n: number, tot: number) => `Stanza ${n} di ${tot}`,
  seiIn: "Sei in",
  inquadraBreve: "Inquadra con la fotocamera",
  cosaTrovi: "Foto e racconto della stanza · Fai domande · Fatti richiamare",
  assistente: (agenzia: string) => `Assistente AI di ${agenzia}`,
  soloDati: "Risponde solo con i dati verificati dall'agenzia",
  senzaFotocamera: "Senza fotocamera?",
  risposta: ({ titolo, localita, link, agente, agenzia }: DatiRisposta) =>
    [
      "Buongiorno,",
      "",
      `grazie per l'interesse per «${titolo}» (${localita}).`,
      "",
      "Può fare subito la visita guidata online, quando le è comodo: foto stanza per stanza e una guida che risponde alle sue domande sulla casa, anche la sera e nel fine settimana.",
      link,
      "",
      "Se poi vuole vederla di persona, mi lasci un recapito dalla pagina o risponda a questo messaggio e la ricontatto.",
      "",
      "Cordiali saluti,",
      agente,
      agenzia,
    ].join("\n"),
};

export type DatiRisposta = { titolo: string; localita: string; link: string; agente: string; agenzia: string };
export type TestiFogli = typeof it;

const es: TestiFogli = {
  visitaGuidata: "Visita guiada",
  qrPer: (link) => `Código QR para ${link}`,
  inquadra: "Escanea el código con la cámara del móvil",
  spiega: "Fotos estancia por estancia y una guía que responde a tus preguntas sobre la casa, a cualquier hora.",
  tiSegue: (agente) => `Te atiende ${agente}`,
  stanzaDi: (n, tot) => `Estancia ${n} de ${tot}`,
  seiIn: "Estás en",
  inquadraBreve: "Escanea con la cámara",
  cosaTrovi: "Fotos y descripción de la estancia · Haz preguntas · Pide que te llamen",
  assistente: (agenzia) => `Asistente IA de ${agenzia}`,
  soloDati: "Responde solo con los datos verificados por la agencia",
  senzaFotocamera: "¿Sin cámara?",
  risposta: ({ titolo, localita, link, agente, agenzia }) =>
    [
      "Buenos días:",
      "",
      `gracias por su interés en «${titolo}» (${localita}).`,
      "",
      "Puede hacer ahora mismo la visita guiada online, cuando le venga bien: fotos estancia por estancia y una guía que responde a sus preguntas sobre la casa, también por la noche y el fin de semana.",
      link,
      "",
      "Si después quiere verla en persona, déjeme sus datos en la página o responda a este mensaje y le contacto.",
      "",
      "Un saludo,",
      agente,
      agenzia,
    ].join("\n"),
};

const en: TestiFogli = {
  visitaGuidata: "Guided tour",
  qrPer: (link) => `QR code for ${link}`,
  inquadra: "Scan the code with your phone's camera",
  spiega: "Photos room by room and a guide that answers your questions about the house, at any time.",
  tiSegue: (agente) => `Your agent: ${agente}`,
  stanzaDi: (n, tot) => `Room ${n} of ${tot}`,
  seiIn: "You're in the",
  inquadraBreve: "Scan with your camera",
  cosaTrovi: "Photos and description of the room · Ask questions · Get a call back",
  assistente: (agenzia) => `AI assistant of ${agenzia}`,
  soloDati: "Answers only with details verified by the agency",
  senzaFotocamera: "No camera?",
  risposta: ({ titolo, localita, link, agente, agenzia }) =>
    [
      "Hello,",
      "",
      `thank you for your interest in «${titolo}» (${localita}).`,
      "",
      "You can take the guided tour online right away, whenever suits you: photos room by room and a guide that answers your questions about the house, evenings and weekends included.",
      link,
      "",
      "If you'd then like to see it in person, leave your details on the page or reply to this message and I'll get back to you.",
      "",
      "Kind regards,",
      agente,
      agenzia,
    ].join("\n"),
};

const TESTI: Record<Lingua, TestiFogli> = { it, es, en };

export function testiFogli(lingua: Lingua): TestiFogli {
  return TESTI[lingua];
}
