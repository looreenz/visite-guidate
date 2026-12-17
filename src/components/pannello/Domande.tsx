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

function quando(iso: string): string {
  return new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", timeZone: "Europe/Zurich" }).format(new Date(iso));
}

const volte = (n: number) => (n === 1 ? "1 volta" : `${n} volte`);

/** Una domanda dei compratori, con il campo per rispondere (o correggere la risposta) e «Togli». */
export function SchedaDomanda({ d }: { d: Domanda }) {
  const risposta = d.status === "risposta";
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-stone-200 bg-white p-4">
      <div className="flex flex-col">
        <span className="font-semibold text-stone-900">«{d.text}»</span>
        <span className="text-xs text-stone-600">
          {d.immobile && <>{d.immobile} · </>}
          chiesta {volte(d.times_asked)}, l&apos;ultima il {quando(d.last_asked_at)}
          {risposta && d.answered_by && <> · risposta di {d.answered_by}</>}
        </span>
      </div>
      <RispostaDomanda id={d.id} domanda={d.text} risposta={risposta ? d.answer : null} />
    </div>
  );
}

export const CAMPI_DOMANDA = "id, text, times_asked, last_asked_at, status, answer, answered_by";
