import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoAgenzia } from "@/components/LogoAgenzia";
import { CONSERVAZIONE_MESI } from "@/lib/contatto";
import { linguaO, type Lingua } from "@/lib/i18n/lingue";
import { getImmobile, getSlugs } from "@/lib/immobile";

export async function generateStaticParams() {
  return (await getSlugs()).map((slug) => ({ slug }));
}

/** Aggiornare quando cambia cosa si raccoglie o quali fornitori si usano (in tutte le lingue). */
const AGGIORNATA: Record<Lingua, string> = {
  it: "22 dicembre 2026",
  es: "22 de diciembre de 2026",
  en: "22 December 2026",
};

const TITOLO: Record<Lingua, string> = {
  it: "Informativa privacy",
  es: "Política de privacidad",
  en: "Privacy notice",
};

export async function generateMetadata({
  params,
}: PageProps<"/[lingua]/i/[slug]/privacy">): Promise<Metadata> {
  return { title: TITOLO[linguaO((await params).lingua)], robots: { index: false } };
}

export default async function Privacy({ params }: PageProps<"/[lingua]/i/[slug]/privacy">) {
  const { lingua: l, slug } = await params;
  const lingua = linguaO(l);
  const immobile = await getImmobile(slug, lingua);
  if (!immobile) notFound();
  const agenzia = immobile.agenzia.nome;
  const Testo = TESTO[lingua];

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-5 py-8 text-[15px] leading-relaxed text-stone-800">
      <header className="flex flex-col gap-4">
        <LogoAgenzia nome={agenzia} logo={immobile.agenzia.logo} className="h-9 self-start" />
        <Link href={`/${lingua}/i/${slug}`} className="text-sm font-semibold text-[#0F5F5C] underline">
          ‹ {{ it: "Torna a", es: "Volver a", en: "Back to" }[lingua]} {immobile.titolo}
        </Link>
        <h1 className="text-2xl font-bold text-stone-900">{TITOLO[lingua]}</h1>
        <p className="text-sm text-stone-600">
          {
            {
              it: `Pagina dell'immobile e guida AI di ${agenzia}. Aggiornata il ${AGGIORNATA.it}.`,
              es: `Página del inmueble y guía con IA de ${agenzia}. Actualizada el ${AGGIORNATA.es}.`,
              en: `Property page and AI guide of ${agenzia}. Updated ${AGGIORNATA.en}.`,
            }[lingua]
          }
        </p>
      </header>
      <Testo agenzia={agenzia} />
    </main>
  );
}

type PropsTesto = { agenzia: string };

function Italiano({ agenzia }: PropsTesto) {
  return (
    <>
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
              <strong>Richiesta di visita</strong>: oltre ai dati del modulo, il giorno e l&apos;ora che proponi. Servono
              all&apos;agente per confermare la visita e segnarla nel suo calendario.
            </li>
            <li>
              <strong>WhatsApp</strong>: se c&apos;è il pulsante e lo usi, si apre WhatsApp con un messaggio che puoi
              cambiare o non inviare. Se scrivi, l&apos;agente vede il tuo numero e la conversazione segue le regole
              sulla privacy di WhatsApp.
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
            <li>
              <strong>Conteggi</strong>: contiamo quante persone aprono la guida ogni giorno e su quali argomenti arrivano
              le domande (per esempio prezzo o spazi). Per non contare due volte la stessa persona usiamo un&apos;impronta
              cifrata di indirizzo IP e tipo di browser, che si cancella da sola dopo un giorno. Restano solo i totali,
              senza il testo delle domande e senza niente che ti identifichi. L&apos;agenzia può mostrarli al proprietario
              della casa, insieme al numero di visite e alle domande rimaste senza risposta, mai con il tuo nome o i tuoi
              recapiti.
            </li>
          </ul>
          <p>La pagina non usa cookie di profilazione né strumenti di statistica di altre aziende. Ricorda solo, se la scegli, la lingua della pagina.</p>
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
    </>
  );
}

/** Traduzione dell'informativa italiana: in caso di dubbio fa fede l'italiano. */
function Spagnolo({ agenzia }: PropsTesto) {
  return (
    <>
        <Sezione titolo="Quién trata tus datos">
          <p>
            El responsable del tratamiento es <strong>{agenzia}</strong>, la agencia que vende el inmueble. La página y la
            guía con IA son un servicio que la agencia usa por su cuenta: el proveedor del servicio trata los datos solo
            según las instrucciones de la agencia.
          </p>
        </Sezione>

        <Sezione titolo="Qué datos y para qué">
          <ul className="list-disc pl-5">
            <li>
              <strong>Formulario «Deja tus datos»</strong>: nombre, teléfono o email, el mensaje y, si nos las das, las
              respuestas sobre presupuesto, hipoteca, plazos y casa que vender. Sirven solo para que el agente te contacte
              sobre este inmueble. Base: tu consentimiento, que registramos con la fecha y el texto. Si la guía ya ha oído
              en el chat alguna de estas respuestas, la encontrarás marcada en el formulario y podrás cambiarla antes de
              enviarlo.
            </li>
            <li>
              <strong>Solicitud de visita</strong>: además de los datos del formulario, el día y la hora que propones. Le
              sirven al agente para confirmar la visita y apuntarla en su calendario.
            </li>
            <li>
              <strong>WhatsApp</strong>: si aparece el botón y lo usas, se abre WhatsApp con un mensaje que puedes cambiar
              o no enviar. Si escribes, el agente ve tu número y la conversación sigue las normas de privacidad de
              WhatsApp.
            </li>
            <li>
              <strong>Nivel de interés</strong>: con las respuestas opcionales sobre presupuesto, hipoteca, plazos y casa
              que vender calculamos automáticamente, con reglas fijas y sin inteligencia artificial, una franja (alto,
              medio o bajo) que la agencia ve junto a tu contacto con el motivo. Sirve solo para decidir a quién llamar
              primero: ninguna solicitud se descarta automáticamente y cada decisión es del agente. Si no respondes a las
              preguntas la franja es más baja, pero el agente ve igualmente tu solicitud.
            </li>
            <li>
              <strong>Preguntas a la guía</strong>: lo que escribes en el chat se envía a un proveedor de inteligencia
              artificial para redactar la respuesta. No guardamos la conversación ni la vinculamos a tu nombre o a tus
              datos de contacto. Las preguntas que la guía no sabe responder se guardan, sin datos que te identifiquen,
              para que la agencia pueda añadir la respuesta. No escribas en el chat datos personales que no hagan falta.
            </li>
            <li>
              <strong>Datos técnicos</strong>: para limitar los abusos usamos una huella cifrada de la dirección IP, que no
              permite recuperar la dirección y se borra sola en un día como máximo.
            </li>
            <li>
              <strong>Recuentos</strong>: contamos cuántas personas abren la guía cada día y sobre qué temas llegan las
              preguntas (por ejemplo, precio o espacios). Para no contar dos veces a la misma persona usamos una huella
              cifrada de la dirección IP y del tipo de navegador, que se borra sola al cabo de un día. Solo quedan los
              totales, sin el texto de las preguntas y sin nada que te identifique. La agencia puede mostrarlos al
              propietario de la casa, junto con el número de visitas y las preguntas que quedaron sin respuesta, nunca con
              tu nombre ni tus datos de contacto.
            </li>
          </ul>
          <p>La página no usa cookies de perfilado ni herramientas de estadística de otras empresas. Solo guarda, si la eliges, la lengua de la página.</p>
        </Sezione>

        <Sezione titolo="Durante cuánto tiempo">
          <p>
            Los datos del formulario se conservan como máximo <strong>{CONSERVAZIONE_MESI} meses</strong> desde el envío y
            después se borran. Puedes pedir que se borren antes en cualquier momento.
          </p>
        </Sezione>

        <Sezione titolo="Dónde">
          <p>
            La base de datos está en la Unión Europea (Irlanda) y las funciones del sitio se ejecutan en Dublín. Para
            enviar el email al agente, para la guía con IA y para los límites contra abusos usamos proveedores
            especializados, algunos de los cuales pueden tratar datos también fuera de Suiza y de la UE, con las garantías
            previstas por la ley (por ejemplo, las cláusulas contractuales tipo).
          </p>
        </Sezione>

        <Sezione titolo="Tus derechos">
          <p>
            Puedes pedir ver, corregir o borrar tus datos y retirar el consentimiento: escribe a {agenzia} o al agente que
            te ha contactado. Si crees que tus datos se tratan mal puedes dirigirte a la autoridad de protección de datos:
            en Suiza el PFPDT (FDPIC), en la UE la autoridad de tu país.
          </p>
        </Sezione>
    </>
  );
}

/** Traduzione dell'informativa italiana: in caso di dubbio fa fede l'italiano. */
function Inglese({ agenzia }: PropsTesto) {
  return (
    <>
        <Sezione titolo="Who handles your data">
          <p>
            The data controller is <strong>{agenzia}</strong>, the agency selling the property. The page and the AI guide
            are a service the agency uses on its own behalf: the service provider handles the data only on the agency&apos;s
            instructions.
          </p>
        </Sezione>

        <Sezione titolo="What data and why">
          <ul className="list-disc pl-5">
            <li>
              <strong>“Leave your details” form</strong>: name, phone or email, your message and, if you give them, your
              answers about budget, mortgage, timing and a home to sell. They are used only so the agent can contact you
              about this property. Legal basis: your consent, which we record with the date and wording. If the guide has
              already heard one of these answers in the chat, you will find it filled in on the form and can change it
              before sending.
            </li>
            <li>
              <strong>Viewing request</strong>: besides the form details, the day and time you suggest. The agent uses them
              to confirm the viewing and put it in their calendar.
            </li>
            <li>
              <strong>WhatsApp</strong>: if the button is there and you use it, WhatsApp opens with a message you can
              change or choose not to send. If you write, the agent sees your number and the conversation follows
              WhatsApp&apos;s privacy rules.
            </li>
            <li>
              <strong>Interest level</strong>: from the optional answers about budget, mortgage, timing and a home to sell
              we automatically work out, with fixed rules and without artificial intelligence, a band (hot, warm or cold)
              that the agency sees next to your enquiry together with the reason. It is used only to decide whom to call
              first: no request is ever discarded automatically and every decision is up to the agent. If you skip the
              questions the band is lower, but the agent still sees your request.
            </li>
            <li>
              <strong>Questions to the guide</strong>: what you type in the chat is sent to an artificial intelligence
              provider to write the answer. We don&apos;t store the conversation or link it to your name or contact
              details. Questions the guide cannot answer are stored, without anything that identifies you, so the agency
              can add the answer. Please don&apos;t type personal details in the chat that aren&apos;t needed.
            </li>
            <li>
              <strong>Technical data</strong>: to limit abuse we use an encrypted fingerprint of your IP address, which
              cannot be turned back into the address and deletes itself within a day.
            </li>
            <li>
              <strong>Counts</strong>: we count how many people open the guide each day and which topics the questions are
              about (for example price or space). To avoid counting the same person twice we use an encrypted fingerprint
              of the IP address and browser type, which deletes itself after a day. Only the totals remain, without the
              text of the questions and without anything that identifies you. The agency may show them to the owner of the
              house, together with the number of viewings and the questions left unanswered, never with your name or
              contact details.
            </li>
          </ul>
          <p>The page uses no profiling cookies and no third-party analytics tools. It only remembers the page language, if you choose one.</p>
        </Sezione>

        <Sezione titolo="How long">
          <p>
            Form data is kept for at most <strong>{CONSERVAZIONE_MESI} months</strong> from when you send it, then
            deleted. You can ask for it to be deleted sooner at any time.
          </p>
        </Sezione>

        <Sezione titolo="Where">
          <p>
            The database is in the European Union (Ireland) and the site&apos;s functions run in Dublin. To email the agent,
            for the AI guide and for the anti-abuse limits we use specialised providers, some of which may also process
            data outside Switzerland and the EU, with the safeguards required by law (for example standard contractual
            clauses).
          </p>
        </Sezione>

        <Sezione titolo="Your rights">
          <p>
            You can ask to see, correct or delete your data and withdraw your consent: write to {agenzia} or to the agent
            who contacted you. If you think your data is being mishandled you can contact the data protection authority:
            in Switzerland the FDPIC, in the EU the authority of your country.
          </p>
        </Sezione>
    </>
  );
}

const TESTO: Record<Lingua, (p: PropsTesto) => React.ReactNode> = {
  it: Italiano,
  es: Spagnolo,
  en: Inglese,
};

function Sezione({ titolo, children }: { titolo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-bold text-stone-900">{titolo}</h2>
      {children}
    </section>
  );
}
