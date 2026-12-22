import { pannelloIn } from "@/lib/pannello/lingua";
import { RispostaDomanda } from "./RispostaDomanda";

export type Domanda = {
  id: string;
  text: string;
  times_asked: number;
  last_asked_at: string;
  status: string;
  answer: string | null;
  answered_by: string | null;
  /** Nome dell'immobile, quando l'elenco ne mostra più di uno. */
  immobile?: string;
};


/** Una domanda dei compratori, con il campo per rispondere (o correggere la risposta) e «Togli». */
export async function SchedaDomanda({ d }: { d: Domanda }) {
  const { t, locale } = await pannelloIn();
  const quando = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "Europe/Zurich" }).format(new Date(d.last_asked_at));
  const risposta = d.status === "risposta";
  return (
    <div className="flex flex-col gap-2.5 rounded-controllo border border-bordo bg-superficie p-4">
      <div className="flex flex-col">
        <span className="font-semibold text-testo">«{d.text}»</span>
        <span className="text-xs text-testo-tenue">
          {d.immobile && <>{d.immobile} · </>}
          {t.domande.chiesta(d.times_asked, quando)}
          {risposta && d.answered_by && t.domande.rispostaDi(d.answered_by)}
        </span>
      </div>
      <RispostaDomanda id={d.id} domanda={d.text} risposta={risposta ? d.answer : null} />
    </div>
  );
}

export const CAMPI_DOMANDA = "id, text, times_asked, last_asked_at, status, answer, answered_by";
