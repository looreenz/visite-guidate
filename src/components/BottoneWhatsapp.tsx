import { useLingua } from "@/components/i18n/Lingua";
import { testiPagina } from "@/lib/i18n/pagina";
import { linkWhatsapp } from "@/lib/whatsapp";

/** Apre WhatsApp con l'agente e un messaggio già scritto. Senza numero pubblico non c'è. */
export function BottoneWhatsapp({
  whatsapp,
  agente,
  titolo,
  localita,
  compatto = false,
}: {
  whatsapp?: string;
  agente: string;
  titolo: string;
  localita: string;
  /** Senza bordo, per la riga sotto il campo della chat. */
  compatto?: boolean;
}) {
  const t = testiPagina(useLingua());
  if (!whatsapp) return null;
  return (
    <a
      href={linkWhatsapp(whatsapp, t.messaggioWhatsapp(agente, `${titolo}, ${localita}`))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.scriviWhatsappA(agente)}
      className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full font-semibold ${
        compatto
          ? "px-2.5 text-[13px] text-[var(--accento)] hover:bg-stone-100"
          : "border border-stone-300 bg-white px-[18px] text-sm text-stone-900 hover:bg-stone-50"
      }`}
    >
      <IconaWhatsapp />
      {t.scriviWhatsapp}
    </a>
  );
}

export function IconaWhatsapp() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1DA851" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21l1.7-4.6A9 9 0 1 1 8 19.6z" />
      <path d="M9 8.5c0 3.6 2.9 6.5 6.5 6.5l.9-1.8-2.3-1.2-.9.9a5 5 0 0 1-2.1-2.1l.9-.9-1.2-2.3z" fill="#1DA851" strokeWidth="0.5" />
    </svg>
  );
}
