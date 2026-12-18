import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoAgenzia } from "@/components/LogoAgenzia";
import { CONSERVAZIONE_MESI } from "@/lib/contatto";
import { getImmobile, getSlugs } from "@/lib/immobile";

export async function generateStaticParams() {
  return (await getSlugs()).map((slug) => ({ slug }));
}

export const metadata: Metadata = { title: "Informativa privacy", robots: { index: false } };

/** Aggiornare quando cambia cosa si raccoglie o quali fornitori si usano. */
const AGGIORNATA = "18 dicembre 2026";

export default async function Privacy({ params }: PageProps<"/i/[slug]/privacy">) {
  const { slug } = await params;
  const immobile = await getImmobile(slug);
  if (!immobile) notFound();
  const agenzia = immobile.agenzia.nome;

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-5 py-8 text-[15px] leading-relaxed text-stone-800">
      <header className="flex flex-col gap-4">
        <LogoAgenzia nome={agenzia} logo={immobile.agenzia.logo} className="h-9 self-start" />
        <Link href={`/i/${slug}`} className="text-sm font-semibold text-[#0F5F5C] underline">
          ‹ Torna a {immobile.titolo}
        </Link>
        <h1 className="text-2xl font-bold text-stone-900">Informativa privacy</h1>
        <p className="text-sm text-stone-600">Pagina dell&apos;immobile e guida AI di {agenzia}. Aggiornata il {AGGIORNATA}.</p>
      </header>

      <Sezione titolo="Chi tratta i tuoi dati">
        <p>
          Il titolare del trattamento è <strong>{agenzia}</strong>, l&apos;agenzia che vende l&apos;immobile. La pagina e la
          guida AI sono un servizio che l&apos;agenzia usa per conto suo: il fornitore del servizio tratta i dati solo
          secondo le istruzioni dell&apos;agenzia.
        </p>
      </Sezione>

      <Sezione titolo="Quali dati e perché">
        <ul className="list-disc pl-5">
          <li>
            <strong>Modulo «Lascia i tuoi dati»</strong>: nome, telefono o email, il messaggio e, se le dai, le risposte
            su budget, mutuo, tempi e casa da vendere. Servono solo a farti ricontattare dall&apos;agente su questo immobile. Base: il tuo
            consenso, che registriamo con data e testo. Se la guida ha già sentito in chat una di queste risposte, la
            trovi già segnata nel modulo e puoi cambiarla prima di inviare.
          </li>
          <li>
            <strong>Livello di interesse</strong>: con le risposte facoltative su budget, mutuo, tempi e casa da vendere
            calcoliamo in automatico, con regole fisse e senza intelligenza artificiale, una fascia (caldo, tiepido o
            freddo) che l&apos;agenzia vede accanto al tuo contatto con il motivo. Serve solo a decidere chi richiamare
            prima: nessuna richiesta viene scartata in automatico e ogni decisione resta all&apos;agente. Se non rispondi
            alle domande la fascia è più bassa, ma l&apos;agente vede comunque la tua richiesta.
          </li>
          <li>
            <strong>Domande alla guida</strong>: quello che scrivi nella chat viene inviato a un fornitore di intelligenza
            artificiale per scrivere la risposta. Non salviamo la conversazione né la colleghiamo al tuo nome o ai tuoi recapiti. Le domande
            a cui la guida non sa rispondere vengono salvate, senza dati che ti identificano, perché l&apos;agenzia possa
            aggiungere la risposta. Non scrivere nella chat dati personali che non servono.
          </li>
          <li>
            <strong>Dati tecnici</strong>: per limitare gli abusi usiamo un&apos;impronta cifrata dell&apos;indirizzo IP,
            che non permette di risalire all&apos;indirizzo e si cancella da sola entro un giorno.
          </li>
        </ul>
        <p>La pagina non usa cookie di profilazione né strumenti di statistica.</p>
      </Sezione>

      <Sezione titolo="Per quanto tempo">
        <p>
          I dati del modulo restano al massimo <strong>{CONSERVAZIONE_MESI} mesi</strong> dall&apos;invio, poi vengono
          cancellati. Puoi chiederne la cancellazione prima in qualsiasi momento.
        </p>
      </Sezione>

      <Sezione titolo="Dove">
        <p>
          Il database è nell&apos;Unione europea (Irlanda) e le funzioni del sito girano a Dublino. Per inviare l&apos;email
          all&apos;agente, per la guida AI e per i limiti anti-abuso usiamo fornitori specializzati, alcuni dei quali possono
          trattare dati anche fuori dalla Svizzera e dall&apos;UE, con le garanzie previste dalla legge (per esempio le
          clausole contrattuali standard).
        </p>
      </Sezione>

      <Sezione titolo="I tuoi diritti">
        <p>
          Puoi chiedere di vedere, correggere o cancellare i tuoi dati e ritirare il consenso: scrivi a {agenzia} o
          all&apos;agente che ti ha ricontattato. Se pensi che i tuoi dati siano trattati male puoi rivolgerti
          all&apos;autorità di protezione dei dati: in Svizzera l&apos;IFPDT, nell&apos;UE l&apos;autorità del tuo paese.
        </p>
      </Sezione>
    </main>
  );
}

function Sezione({ titolo, children }: { titolo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold text-stone-900">{titolo}</h2>
      {children}
    </section>
  );
}
