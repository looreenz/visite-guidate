/** Giorno e ora delle visite, condivisi tra il modulo, il server e il pannello. */

import { LOCALE, type Lingua } from "./i18n/lingue";

/** Gli immobili sono tutti in questo fuso (Svizzera, Italia, Spagna): l'ora è quella della casa. */
export const FUSO_VISITE = "Europe/Zurich";

/** Gli stati salvati nel database (lead.visit_status): non cambiarli. */
export const STATI_VISITA = ["da_confermare", "confermata", "annullata"] as const;
export type StatoVisita = (typeof STATI_VISITA)[number];

/** Le ore che il compratore può proporre: ogni mezz'ora, dalle 8:00 alle 19:30. */
export const ORARI_VISITA = Array.from({ length: 24 }, (_, i) => {
  const minuti = 8 * 60 + i * 30;
  return `${String(Math.floor(minuti / 60)).padStart(2, "0")}:${String(minuti % 60).padStart(2, "0")}`;
});

/** Si può proporre una visita fino a tre mesi da oggi. */
const GIORNI_MASSIMI = 90;

/** Quanto dura la visita nel file per il calendario. L'agente la può cambiare da lì. */
export const DURATA_VISITA_MINUTI = 60;

/** Giorno (AAAA-MM-GG) e ora (HH:MM) di un istante, nel fuso delle visite. */
export function giornoEOra(d: Date): { giorno: string; ora: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: FUSO_VISITE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { giorno: `${p.year}-${p.month}-${p.day}`, ora: `${p.hour}:${p.minute}` };
}

/** Il primo e l'ultimo giorno che si possono scegliere. */
export function giorniPossibili(adesso = new Date()): { min: string; max: string } {
  return {
    min: giornoEOra(adesso).giorno,
    max: giornoEOra(new Date(adesso.getTime() + GIORNI_MASSIMI * 86_400_000)).giorno,
  };
}

/** L'istante di un giorno e un'ora nel fuso delle visite, o null se non esistono. */
export function istanteVisita(giorno: string, ora: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(giorno) || !/^\d{2}:\d{2}$/.test(ora)) return null;
  const comeUtc = Date.parse(`${giorno}T${ora}:00Z`);
  if (Number.isNaN(comeUtc)) return null;
  // Il fuso è a una o due ore da UTC, secondo l'ora legale: vale quella che torna indietro giusta.
  for (const ore of [1, 2]) {
    const d = new Date(comeUtc - ore * 3_600_000);
    const letto = giornoEOra(d);
    if (letto.giorno === giorno && letto.ora === ora) return d;
  }
  return null;
}

/** L'istante proposto, se è nel futuro ed entro il limite; altrimenti null. */
export function visitaPossibile(giorno: string, ora: string, adesso = new Date()): Date | null {
  const d = istanteVisita(giorno, ora);
  return d && d > adesso && giorno <= giorniPossibili(adesso).max ? d : null;
}

/** Le visite iniziate da meno di un'ora sono ancora in corso: restano tra le prossime. */
export function unOraFa(): Date {
  return new Date(Date.now() - 3_600_000);
}

/** «sabato 27 dicembre alle 10:00», nella lingua indicata. */
export function testoVisita(d: Date, lingua: Lingua): string {
  const giorno = new Intl.DateTimeFormat(LOCALE[lingua], {
    timeZone: FUSO_VISITE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(d);
  const { ora } = giornoEOra(d);
  if (lingua === "en") return `${giorno} at ${ora}`;
  // Solo all'una si dice «all'01:00» e «a la 01:00».
  if (lingua === "es") return `${giorno} a ${ora.startsWith("01") ? "la" : "las"} ${ora}`;
  return `${giorno} ${ora.startsWith("01") ? "all'" : "alle "}${ora}`;
}

/** «sab 27 dic, 10:00», per gli elenchi. */
export function visitaBreve(d: Date, lingua: Lingua): string {
  const giorno = new Intl.DateTimeFormat(LOCALE[lingua], {
    timeZone: FUSO_VISITE,
    weekday: "short",
    day: "numeric",
    month: "short",
  })
    .format(d)
    .replace(",", "");
  return `${giorno}, ${giornoEOra(d).ora}`;
}
