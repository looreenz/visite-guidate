import { DURATA_VISITA_MINUTI, type StatoVisita } from "./visita";

export type EventoVisita = {
  /** L'id del contatto: riscaricando il file il calendario aggiorna l'evento, non ne crea un altro. */
  id: string;
  inizio: Date;
  stato: StatoVisita;
  titolo: string;
  luogo: string;
  descrizione: string;
  /** Quando la visita è cambiata l'ultima volta. */
  aggiornata: Date;
};

const STATO_ICS: Record<StatoVisita, string> = {
  da_confermare: "TENTATIVE",
  confermata: "CONFIRMED",
  annullata: "CANCELLED",
};

/** La visita come file iCalendar (RFC 5545), da aprire con Google, Apple o Outlook. */
export function fileCalendario(e: EventoVisita): string {
  const fine = new Date(e.inizio.getTime() + DURATA_VISITA_MINUTI * 60_000);
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Visite guidate//Visite//IT",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:visita-${e.id}@visite-guidate`,
      // Cresce a ogni modifica: dice al calendario quale versione è la più recente.
      `SEQUENCE:${Math.floor(e.aggiornata.getTime() / 1000)}`,
      `DTSTAMP:${dataUtc(e.aggiornata)}`,
      `DTSTART:${dataUtc(e.inizio)}`,
      `DTEND:${dataUtc(fine)}`,
      `STATUS:${STATO_ICS[e.stato]}`,
      `SUMMARY:${proteggi(e.titolo)}`,
      `LOCATION:${proteggi(e.luogo)}`,
      `DESCRIPTION:${proteggi(e.descrizione)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(piega)
      .join("\r\n") + "\r\n"
  );
}

function dataUtc(d: Date): string {
  return d.toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function proteggi(testo: string): string {
  return testo.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\r|\n/g, "\\n");
}

/** Le righe vanno divise ogni 75 byte, senza spezzare un carattere. */
function piega(riga: string): string {
  const pezzi: string[] = [];
  let pezzo = "";
  let byte = 0;
  for (const c of riga) {
    const n = new TextEncoder().encode(c).length;
    if (byte + n > 74) {
      pezzi.push(pezzo);
      pezzo = "";
      byte = 0;
    }
    pezzo += c;
    byte += n;
  }
  return [...pezzi, pezzo].join("\r\n ");
}
