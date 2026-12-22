import type { Lingua } from "./lingue";

/**
 * Testi della pagina dell'immobile per chi la visita: chat, scheda, foto, modulo di
 * contatto e messaggi del server. L'italiano fa da modello: le altre lingue devono avere
 * le stesse chiavi.
 */
const it = {
  // Saluto della guida
  presentati: (guida: string, agenzia: string) =>
    `Ciao, sono ${guida}, l'assistente AI di ${agenzia}.`,
  invitoConPresentazione: "Ti presento la casa in breve, poi chiedimi quello che vuoi sapere.",
  invitoSenzaPresentazione: "Conosco questa casa stanza per stanza: chiedimi quello che vuoi sapere.",
  assistenteDi: (agenzia: string) => `assistente AI di ${agenzia}`,
  leggiPresentazione: "Leggi la presentazione della casa",
  chiudiPresentazione: "Chiudi la presentazione",
  testoApprovatoDa: (agenzia: string) => `Testo approvato da ${agenzia}`,

  // Testata, foto e scheda
  immobileDiProva: "IMMOBILE DI PROVA",
  fotoPrincipale: "Foto principale",
  esterno: "Esterno",
  fotoScorri: "Foto dell'immobile, scorri per vederle tutte",
  apriFoto: (didascalia: string) => `Apri le foto in grande: ${didascalia}`,
  fotoConto: (n: number) => `Foto (${n})`,
  tutteLeFoto: (n: number) => `Tutte le foto (${n})`,
  vediLeFoto: (n: number) => `Vedi le foto (${n})`,
  foto: "Foto",
  scheda: "Scheda",
  schedaImmobile: "Scheda dell'immobile",
  lImmobile: "L'immobile",
  riassunto: (m2: number, locali: number, classe: string) =>
    `${m2} m² · ${locali} locali · Classe ${classe}`,
  verificatiDa: (agenzia: string, data: string) => `Dati verificati da ${agenzia} il ${data}`,
  campi: {
    prezzo: "Prezzo",
    spese: "Spese",
    alMese: "/mese",
    superficie: "Superficie",
    locali: "Locali",
    piano: "Piano",
    ascensore: "Ascensore",
    classe: "Classe energetica",
    anno: "Anno",
    riscaldamento: "Riscaldamento",
    disponibilita: "Disponibilità",
    si: "Sì",
    no: "No",
  },

  // Stanze
  stanze: "Stanze",
  stanzaDi: (n: number, tot: number) => `Stanza ${n} di ${tot}`,
  faiIlGiro: "Fai il giro",

  // Chat
  // Visita e WhatsApp
  chiediVisita: "Chiedi una visita",
  proponiVisita: (agente: string) =>
    `Scegli giorno e ora qui sotto e invia la richiesta. La visita è fissata solo quando ${agente} la conferma.`,
  scriviWhatsapp: "WhatsApp",
  scriviWhatsappA: (agente: string) => `Scrivi a ${agente} su WhatsApp`,
  messaggioWhatsapp: (agente: string, immobile: string) =>
    `Ciao ${agente}, ho visto la pagina di «${immobile}» e vorrei saperne di più.`,
  introVisita: (agente: string) =>
    `Proponi quando vorresti venire: ${agente} controlla la sua agenda e ti ricontatta per confermare.`,
  giorno: "Giorno",
  ora: "Ora",
  scegliOra: "Scegli l'ora",
  chiediVisitaA: (agente: string) => `Chiedi la visita a ${agente}`,
  grazieVisita: (agente: string, quando: string) =>
    `Grazie, ${agente} ha ricevuto la tua richiesta di visita per ${quando}.`,
  visitaDaConfermare: (agente: string) =>
    `La visita non è ancora confermata: ${agente} ti ricontatta per confermarla o proporti un altro orario.`,
  erroreQuando: "Scegli un giorno e un'ora da adesso ai prossimi tre mesi",
  /** Il messaggio che l'agente manda al compratore dal pannello, dopo la conferma. */
  confermaVisita: (nome: string, agente: string, immobile: string, quando: string) =>
    `Ciao ${nome}, sono ${agente}. Ti confermo la visita a «${immobile}» per ${quando}. A presto!`,
  oggettoConferma: (immobile: string) => `Visita confermata: ${immobile}`,

  staScrivendo: (guida: string) => `${guida} sta scrivendo…`,
  erroreChat: (agente: string) =>
    `Non riesco a rispondere in questo momento. Riprova tra poco oppure lascia i tuoi dati a ${agente}.`,
  lasciaDatiA: (agente: string) => `Lascia i tuoi dati a ${agente}`,
  lasciaDati: "Lascia i dati",
  scriviDomanda: "Scrivi una domanda",
  chiediCasa: "Chiedi qualcosa sulla casa…",
  chiediStanza: "Chiedi qualcosa su questa stanza…",
  invia: "Invia",
  contatta: (agente: string) => `Contatta ${agente}`,
  chiudi: "Chiudi",
  vuoiVisitarla: "Vuoi visitarla o hai altre domande?",
  tiRicontatta: (agente: string, agenzia: string) => `${agente} di ${agenzia} ti ricontatta.`,

  // Modulo di contatto
  grazie: (agente: string) => `Grazie, ${agente} ha ricevuto i tuoi dati e ti ricontatterà presto.`,
  tornaAllaVisita: "Torna alla visita",
  introModulo: (agente: string) =>
    `${agente} ti ricontatta per rispondere alle tue domande, fissare una visita o parlare di un'offerta.`,
  nome: "Nome",
  recapito: "Telefono o email (almeno uno)",
  telefono: "Telefono",
  email: "Email",
  messaggio: "Messaggio",
  facoltativo: "(facoltativo)",
  quattroDomande: (agente: string) => `Quattro domande facoltative per ${agente}`,
  giaSegnato: "Abbiamo già segnato quello che hai detto in chat: controlla e cambia se serve.",
  budgetMassimo: "Budget massimo",
  domandaMutuo: "A che punto è il mutuo?",
  domandaTempi: "Quando vorresti comprare?",
  domandaVendita: "Devi prima vendere una casa?",
  mutuo: {
    approvato: "Già approvato",
    in_corso: "Richiesta in corso",
    si: "Non ancora chiesto",
    no: "Non serve",
  },
  tempi: {
    subito: "Subito",
    "3_mesi": "Entro 3 mesi",
    "6_mesi_e_oltre": "Più avanti",
  },
  vendita: { si: "Sì", no: "No" },
  consenso: (agenzia: string) =>
    `Accetto che ${agenzia} usi questi dati solo per ricontattarmi su questo immobile. Posso chiederne la cancellazione in qualsiasi momento.`,
  informativaPrivacy: "Informativa privacy",
  invio: "Invio…",
  inviaA: (agente: string) => `Invia a ${agente}`,
  conservazione: (mesi: number) =>
    `I dati sono conservati al massimo ${mesi} mesi e usati solo per questo contatto.`,

  // Errori del modulo (dal server)
  erroreNome: "Scrivi il tuo nome",
  erroreEmail: "Controlla l'indirizzo email",
  erroreConsenso: "Serve il consenso per inviare i dati",
  erroreRecapito: "Lascia almeno un telefono o un'email",
  controllaCampi: "Controlla i campi segnati.",
  troppeRichieste: (quando: string) =>
    `Hai già inviato diverse richieste. Riprova ${quando}, oppure aspetta che l'agente ti ricontatti.`,
  immobileOccupato:
    "In questo momento non riusciamo a ricevere altre richieste per questo immobile. Riprova più tardi.",
  nonDisponibile: "Questo immobile non è più disponibile.",
  invioFallito: "Non siamo riusciti a inviare i dati. Riprova tra poco.",

  // Limiti della chat (dal server)
  conversazioneLunga:
    "Abbiamo parlato tanto! Per le altre domande lascia i tuoi dati: ti risponde direttamente l'agente.",
  troppoVeloce: (quando: string) => `Stai scrivendo più veloce di me! Riprova ${quando}.`,
  troppeDomande: (quando: string) =>
    `Hai fatto tante domande in poco tempo: riprendiamo ${quando}. Intanto puoi lasciare i tuoi dati all'agente.`,
  guidaOccupata:
    "In questo momento la guida è molto richiesta e non riesce a rispondere. Lascia i tuoi dati: l'agente ti ricontatta.",
  traQuanto: {
    secondi: "tra qualche secondo",
    minuto: "tra un minuto",
    minuti: (n: number) => `tra ${n} minuti`,
    ora: "tra un'ora",
    ore: (n: number) => `tra ${n} ore`,
    domani: "domani",
  },

  // Titoli delle pagine
  titoloImmobile: "Immobile",
  titoloStanza: "Stanza",
};

export type TestiPagina = typeof it;

const es: TestiPagina = {
  presentati: (guida, agenzia) => `Hola, soy ${guida}, la asistente de IA de ${agenzia}.`,
  invitoConPresentazione: "Te presento la casa en breve y luego pregúntame lo que quieras saber.",
  invitoSenzaPresentazione: "Conozco esta casa habitación por habitación: pregúntame lo que quieras saber.",
  assistenteDi: (agenzia) => `asistente de IA de ${agenzia}`,
  leggiPresentazione: "Lee la presentación de la casa",
  chiudiPresentazione: "Cerrar la presentación",
  testoApprovatoDa: (agenzia) => `Texto aprobado por ${agenzia}`,

  immobileDiProva: "INMUEBLE DE PRUEBA",
  fotoPrincipale: "Foto principal",
  esterno: "Exterior",
  fotoScorri: "Fotos del inmueble, desliza para verlas todas",
  apriFoto: (didascalia) => `Ver las fotos en grande: ${didascalia}`,
  fotoConto: (n) => `Fotos (${n})`,
  tutteLeFoto: (n) => `Todas las fotos (${n})`,
  vediLeFoto: (n) => `Ver las fotos (${n})`,
  foto: "Fotos",
  scheda: "Ficha",
  schedaImmobile: "Ficha del inmueble",
  lImmobile: "El inmueble",
  riassunto: (m2, locali, classe) => `${m2} m² · ${locali} estancias · Clase ${classe}`,
  verificatiDa: (agenzia, data) => `Datos verificados por ${agenzia} el ${data}`,
  campi: {
    prezzo: "Precio",
    spese: "Gastos",
    alMese: "/mes",
    superficie: "Superficie",
    locali: "Estancias",
    piano: "Planta",
    ascensore: "Ascensor",
    classe: "Clase energética",
    anno: "Año",
    riscaldamento: "Calefacción",
    disponibilita: "Disponibilidad",
    si: "Sí",
    no: "No",
  },

  stanze: "Habitaciones",
  stanzaDi: (n, tot) => `Habitación ${n} de ${tot}`,
  faiIlGiro: "Recorre la casa",

  chiediVisita: "Pide una visita",
  proponiVisita: (agente) =>
    `Elige el día y la hora aquí abajo y envía la solicitud. La visita queda fijada solo cuando ${agente} la confirme.`,
  scriviWhatsapp: "WhatsApp",
  scriviWhatsappA: (agente) => `Escribe a ${agente} por WhatsApp`,
  messaggioWhatsapp: (agente, immobile) =>
    `Hola, ${agente}: he visto la página de «${immobile}» y me gustaría saber más.`,
  introVisita: (agente) =>
    `Propón cuándo te gustaría venir: ${agente} mira su agenda y se pone en contacto contigo para confirmar.`,
  giorno: "Día",
  ora: "Hora",
  scegliOra: "Elige la hora",
  chiediVisitaA: (agente) => `Pide la visita a ${agente}`,
  grazieVisita: (agente, quando) => `Gracias, ${agente} ha recibido tu solicitud de visita para el ${quando}.`,
  visitaDaConfermare: (agente) =>
    `La visita aún no está confirmada: ${agente} se pondrá en contacto contigo para confirmarla o proponerte otra hora.`,
  erroreQuando: "Elige un día y una hora entre ahora y los próximos tres meses",
  confermaVisita: (nome, agente, immobile, quando) =>
    `Hola, ${nome}, soy ${agente}. Te confirmo la visita a «${immobile}» para el ${quando}. ¡Hasta pronto!`,
  oggettoConferma: (immobile) => `Visita confirmada: ${immobile}`,

  staScrivendo: (guida) => `${guida} está escribiendo…`,
  erroreChat: (agente) =>
    `No puedo responder en este momento. Vuelve a intentarlo dentro de un rato o deja tus datos a ${agente}.`,
  lasciaDatiA: (agente) => `Deja tus datos a ${agente}`,
  lasciaDati: "Deja tus datos",
  scriviDomanda: "Escribe una pregunta",
  chiediCasa: "Pregunta algo sobre la casa…",
  chiediStanza: "Pregunta algo sobre esta habitación…",
  invia: "Enviar",
  contatta: (agente) => `Contacta con ${agente}`,
  chiudi: "Cerrar",
  vuoiVisitarla: "¿Quieres visitarla o tienes más preguntas?",
  tiRicontatta: (agente, agenzia) => `${agente}, de ${agenzia}, te llamará.`,

  grazie: (agente) => `Gracias, ${agente} ha recibido tus datos y se pondrá en contacto contigo pronto.`,
  tornaAllaVisita: "Volver a la visita",
  introModulo: (agente) =>
    `${agente} se pondrá en contacto contigo para responder a tus preguntas, concertar una visita o hablar de una oferta.`,
  nome: "Nombre",
  recapito: "Teléfono o email (al menos uno)",
  telefono: "Teléfono",
  email: "Email",
  messaggio: "Mensaje",
  facoltativo: "(opcional)",
  quattroDomande: (agente) => `Cuatro preguntas opcionales para ${agente}`,
  giaSegnato: "Ya hemos marcado lo que has dicho en el chat: revísalo y cámbialo si hace falta.",
  budgetMassimo: "Presupuesto máximo",
  domandaMutuo: "¿Cómo va la hipoteca?",
  domandaTempi: "¿Cuándo te gustaría comprar?",
  domandaVendita: "¿Tienes que vender antes una casa?",
  mutuo: {
    approvato: "Ya aprobada",
    in_corso: "Solicitud en curso",
    si: "Aún no solicitada",
    no: "No la necesito",
  },
  tempi: {
    subito: "Ya",
    "3_mesi": "En 3 meses",
    "6_mesi_e_oltre": "Más adelante",
  },
  vendita: { si: "Sí", no: "No" },
  consenso: (agenzia) =>
    `Acepto que ${agenzia} use estos datos solo para contactarme sobre este inmueble. Puedo pedir que se borren en cualquier momento.`,
  informativaPrivacy: "Política de privacidad",
  invio: "Enviando…",
  inviaA: (agente) => `Enviar a ${agente}`,
  conservazione: (mesi) =>
    `Los datos se conservan como máximo ${mesi} meses y solo se usan para este contacto.`,

  erroreNome: "Escribe tu nombre",
  erroreEmail: "Revisa la dirección de email",
  erroreConsenso: "Necesitamos tu consentimiento para enviar los datos",
  erroreRecapito: "Deja al menos un teléfono o un email",
  controllaCampi: "Revisa los campos marcados.",
  troppeRichieste: (quando) =>
    `Ya has enviado varias solicitudes. Vuelve a intentarlo ${quando} o espera a que el agente te contacte.`,
  immobileOccupato:
    "En este momento no podemos recibir más solicitudes para este inmueble. Vuelve a intentarlo más tarde.",
  nonDisponibile: "Este inmueble ya no está disponible.",
  invioFallito: "No hemos podido enviar los datos. Vuelve a intentarlo dentro de un rato.",

  conversazioneLunga:
    "¡Hemos hablado mucho! Para el resto de preguntas deja tus datos: te responderá directamente el agente.",
  troppoVeloce: (quando) => `¡Escribes más rápido que yo! Vuelve a intentarlo ${quando}.`,
  troppeDomande: (quando) =>
    `Has hecho muchas preguntas en poco tiempo: seguimos ${quando}. Mientras tanto puedes dejar tus datos al agente.`,
  guidaOccupata:
    "En este momento la guía está muy solicitada y no puede responder. Deja tus datos: el agente se pondrá en contacto contigo.",
  traQuanto: {
    secondi: "dentro de unos segundos",
    minuto: "dentro de un minuto",
    minuti: (n) => `dentro de ${n} minutos`,
    ora: "dentro de una hora",
    ore: (n) => `dentro de ${n} horas`,
    domani: "mañana",
  },

  titoloImmobile: "Inmueble",
  titoloStanza: "Habitación",
};

const en: TestiPagina = {
  presentati: (guida, agenzia) => `Hi, I'm ${guida}, the AI assistant of ${agenzia}.`,
  invitoConPresentazione: "Here's a quick introduction to the house, then ask me anything you'd like to know.",
  invitoSenzaPresentazione: "I know this house room by room: ask me anything you'd like to know.",
  assistenteDi: (agenzia) => `AI assistant of ${agenzia}`,
  leggiPresentazione: "Read the introduction to the house",
  chiudiPresentazione: "Close the introduction",
  testoApprovatoDa: (agenzia) => `Text approved by ${agenzia}`,

  immobileDiProva: "SAMPLE PROPERTY",
  fotoPrincipale: "Main photo",
  esterno: "Outside",
  fotoScorri: "Property photos, swipe to see them all",
  apriFoto: (didascalia) => `Open the photos full size: ${didascalia}`,
  fotoConto: (n) => `Photos (${n})`,
  tutteLeFoto: (n) => `All photos (${n})`,
  vediLeFoto: (n) => `See the photos (${n})`,
  foto: "Photos",
  scheda: "Details",
  schedaImmobile: "Property details",
  lImmobile: "The property",
  riassunto: (m2, locali, classe) => `${m2} m² · ${locali} rooms · Class ${classe}`,
  verificatiDa: (agenzia, data) => `Details verified by ${agenzia} on ${data}`,
  campi: {
    prezzo: "Price",
    spese: "Fees",
    alMese: "/month",
    superficie: "Floor area",
    locali: "Rooms",
    piano: "Floor",
    ascensore: "Lift",
    classe: "Energy class",
    anno: "Year built",
    riscaldamento: "Heating",
    disponibilita: "Available",
    si: "Yes",
    no: "No",
  },

  stanze: "Rooms",
  stanzaDi: (n, tot) => `Room ${n} of ${tot}`,
  faiIlGiro: "Take the tour",

  chiediVisita: "Request a viewing",
  proponiVisita: (agente) =>
    `Choose a day and time below and send the request. The viewing is only booked once ${agente} confirms it.`,
  scriviWhatsapp: "WhatsApp",
  scriviWhatsappA: (agente) => `Message ${agente} on WhatsApp`,
  messaggioWhatsapp: (agente, immobile) =>
    `Hi ${agente}, I've seen the page for “${immobile}” and I'd like to know more.`,
  introVisita: (agente) =>
    `Suggest when you'd like to come: ${agente} will check their diary and get back to you to confirm.`,
  giorno: "Day",
  ora: "Time",
  scegliOra: "Choose a time",
  chiediVisitaA: (agente) => `Request the viewing with ${agente}`,
  grazieVisita: (agente, quando) => `Thank you, ${agente} has received your viewing request for ${quando}.`,
  visitaDaConfermare: (agente) =>
    `The viewing isn't confirmed yet: ${agente} will get back to you to confirm it or suggest another time.`,
  erroreQuando: "Choose a day and time between now and the next three months",
  confermaVisita: (nome, agente, immobile, quando) =>
    `Hi ${nome}, this is ${agente}. I'm confirming your viewing of “${immobile}” on ${quando}. See you soon!`,
  oggettoConferma: (immobile) => `Viewing confirmed: ${immobile}`,

  staScrivendo: (guida) => `${guida} is typing…`,
  erroreChat: (agente) =>
    `I can't answer right now. Please try again shortly or leave your details for ${agente}.`,
  lasciaDatiA: (agente) => `Leave your details for ${agente}`,
  lasciaDati: "Leave details",
  scriviDomanda: "Type a question",
  chiediCasa: "Ask something about the house…",
  chiediStanza: "Ask something about this room…",
  invia: "Send",
  contatta: (agente) => `Contact ${agente}`,
  chiudi: "Close",
  vuoiVisitarla: "Would you like to view it or have more questions?",
  tiRicontatta: (agente, agenzia) => `${agente} from ${agenzia} will get back to you.`,

  grazie: (agente) => `Thank you, ${agente} has received your details and will get back to you soon.`,
  tornaAllaVisita: "Back to the tour",
  introModulo: (agente) =>
    `${agente} will get back to you to answer your questions, arrange a viewing or discuss an offer.`,
  nome: "Name",
  recapito: "Phone or email (at least one)",
  telefono: "Phone",
  email: "Email",
  messaggio: "Message",
  facoltativo: "(optional)",
  quattroDomande: (agente) => `Four optional questions for ${agente}`,
  giaSegnato: "We've already filled in what you said in the chat: check it and change it if needed.",
  budgetMassimo: "Maximum budget",
  domandaMutuo: "Where are you with your mortgage?",
  domandaTempi: "When would you like to buy?",
  domandaVendita: "Do you need to sell a home first?",
  mutuo: {
    approvato: "Already approved",
    in_corso: "Application in progress",
    si: "Not applied yet",
    no: "Don't need one",
  },
  tempi: {
    subito: "Right away",
    "3_mesi": "Within 3 months",
    "6_mesi_e_oltre": "Later on",
  },
  vendita: { si: "Yes", no: "No" },
  consenso: (agenzia) =>
    `I agree that ${agenzia} may use these details only to contact me about this property. I can ask for them to be deleted at any time.`,
  informativaPrivacy: "Privacy notice",
  invio: "Sending…",
  inviaA: (agente) => `Send to ${agente}`,
  conservazione: (mesi) =>
    `Your details are kept for at most ${mesi} months and used only for this enquiry.`,

  erroreNome: "Please enter your name",
  erroreEmail: "Please check the email address",
  erroreConsenso: "We need your consent to send your details",
  erroreRecapito: "Please leave at least a phone number or an email",
  controllaCampi: "Please check the highlighted fields.",
  troppeRichieste: (quando) =>
    `You've already sent several requests. Please try again ${quando}, or wait for the agent to contact you.`,
  immobileOccupato:
    "We can't take any more requests for this property right now. Please try again later.",
  nonDisponibile: "This property is no longer available.",
  invioFallito: "We couldn't send your details. Please try again shortly.",

  conversazioneLunga:
    "We've covered a lot! For any other questions, leave your details and the agent will answer you directly.",
  troppoVeloce: (quando) => `You're typing faster than I can answer! Try again ${quando}.`,
  troppeDomande: (quando) =>
    `You've asked a lot of questions in a short time: let's pick up again ${quando}. Meanwhile you can leave your details for the agent.`,
  guidaOccupata:
    "The guide is very busy right now and can't answer. Leave your details and the agent will get back to you.",
  traQuanto: {
    secondi: "in a few seconds",
    minuto: "in a minute",
    minuti: (n) => `in ${n} minutes`,
    ora: "in an hour",
    ore: (n) => `in ${n} hours`,
    domani: "tomorrow",
  },

  titoloImmobile: "Property",
  titoloStanza: "Room",
};

const TESTI: Record<Lingua, TestiPagina> = { it, es, en };

export function testiPagina(lingua: Lingua): TestiPagina {
  return TESTI[lingua];
}
