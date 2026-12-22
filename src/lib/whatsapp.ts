/**
 * Un numero scritto a mano in formato internazionale ("+41791234567"), o null se manca il
 * prefisso del paese: indovinarlo aprirebbe la conversazione con un'altra persona.
 */
export function numeroInternazionale(testo: string): string | null {
  const n = testo
    .replace(/\(0\)/g, "")
    .replace(/[\s().\-/]/g, "")
    .replace(/^00/, "+");
  return /^\+[1-9]\d{6,14}$/.test(n) ? n : null;
}

/** Apre WhatsApp sulla conversazione con quel numero, con il messaggio già scritto (non inviato). */
export function linkWhatsapp(numero: string, messaggio: string): string {
  return `https://wa.me/${numero.replace(/\D/g, "")}?text=${encodeURIComponent(messaggio)}`;
}
