"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import type { Precompilati } from "@/lib/contatto";
import type { Foto } from "@/lib/immobile";
import { BottoneWhatsapp } from "./BottoneWhatsapp";
import { ModuloContatto } from "./ModuloContatto";
import { SchedaDesktop } from "./SchedaDesktop";
import { LogoAgenzia } from "@/components/LogoAgenzia";
import { useLingua } from "@/components/i18n/Lingua";
import { SceltaLingua } from "@/components/i18n/SceltaLingua";
import { testiPagina } from "@/lib/i18n/pagina";


export type PropsGuida = {
  slug: string;
  titolo: string;
  localita: string;
  foto?: Foto;
  demo: boolean;
  agenzia: string;
  /** Logo dell'agenzia (percorso in public/), se c'è. */
  logo?: string;
  accento: string;
  agente: string;
  /** Slug dell'agente scelto con ?da= nel link: va alla guida e al modulo di contatto. */
  da?: string;
  /** Numero WhatsApp pubblico dell'agente, se c'è. */
  whatsapp?: string;
  guida: string;
  saluto: { presentati: string; invito: string };
  /** Presentazione della casa approvata dall'agenzia, mostrata dopo il saluto. */
  presentazione?: string;
  prezzo: string;
  /** Valuta del prezzo, per la domanda sul budget nel modulo di contatto. */
  valuta: string;
  riassunto: string;
  dati: { k: string; v: string }[];
  verificato: string;
  stanze: { id: string; nome: string; foto?: Foto }[];
  /** Sulla pagina di una stanza (arrivo dal QR della stanza): il suo testo approvato. */
  stanza?: { id: string; nome: string; racconto: string };
  domandeSuggerite: string[];
};

/** Il messaggio per il visitatore che il server manda con un errore (es. limite superato). */
function messaggioErrore(e: Error): string | null {
  try {
    const corpo: unknown = JSON.parse(e.message);
    if (corpo && typeof corpo === "object" && "messaggio" in corpo) {
      return typeof corpo.messaggio === "string" ? corpo.messaggio : null;
    }
  } catch {
    // Non è una risposta del nostro server: messaggio generico.
  }
  return null;
}

export function GuidaChat(props: PropsGuida) {
  const { slug, accento } = props;
  const lingua = useLingua();
  const t = testiPagina(lingua);
  const [input, setInput] = useState("");
  const [schedaAperta, setSchedaAperta] = useState(false);
  // Il modulo aperto: solo i dati, o la richiesta di visita con giorno e ora.
  const [modulo, setModulo] = useState<"contatto" | "visita" | null>(null);
  const [galleriaAperta, setGalleriaAperta] = useState(false);
  const [fotoVisibile, setFotoVisibile] = useState(0);
  const [presentazioneAperta, setPresentazioneAperta] = useState(false);

  // Apre la galleria e porta in vista la foto toccata.
  function apriGalleria(indice: number) {
    setGalleriaAperta(true);
    requestAnimationFrame(() =>
      document.getElementById(`foto-${indice}`)?.scrollIntoView({ block: "start" }),
    );
  }
  const fondo = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: { slug, da: props.da, stanza: props.stanza?.id, lingua },
    }),
  });

  // Le risposte che la guida ha sentito in chat (budget, mutuo, giorno della visita...): vale
  // l'ultima detta. Il modulo le mostra già selezionate, modificabili.
  const precompilati = messages
    .flatMap((m) => m.parts)
    .reduce<Precompilati | undefined>(
      (ultimo, p) =>
        (p.type === "tool-apri_contatto" || p.type === "tool-apri_visita") && p.state === "output-available"
          ? // Il giorno come data sta nella risposta dello strumento, non in quello che passa il modello.
            { ...ultimo, ...(p.input as Precompilati), ...(p.output as Precompilati) }
          : ultimo,
      undefined,
    );

  // Tutte le foto: prima la principale, poi quelle delle stanze che ne hanno una.
  // Sulla pagina di una stanza si parte dalla foto di quella stanza.
  const tutte = [
    ...(props.foto ? [{ ...props.foto, didascalia: t.esterno }] : []),
    ...props.stanze.flatMap((st) =>
      st.foto ? [{ ...st.foto, didascalia: st.nome }] : [],
    ),
  ];
  const daQui = props.stanza ? tutte.findIndex((f) => f.didascalia === props.stanza!.nome) : -1;
  const galleria = daQui > 0 ? [...tutte.slice(daQui), ...tutte.slice(0, daQui)] : tutte;

  // Link alle pagine della casa e delle stanze, tenendo l'agente scelto nel link.
  const conDa = (percorso: string) =>
    props.da ? `${percorso}?da=${encodeURIComponent(props.da)}` : percorso;
  const linkStanza = (id: string) => conDa(`/${lingua}/i/${slug}/${id}`);
  const indiceStanza = props.stanza ? props.stanze.findIndex((st) => st.id === props.stanza!.id) : -1;
  const successiva = indiceStanza >= 0 ? props.stanze[indiceStanza + 1] : undefined;

  const occupata = status === "submitted" || status === "streaming";
  const chiesto = new Set(
    messages
      .filter((m) => m.role === "user")
      .flatMap((m) => m.parts)
      .map((p) => (p.type === "text" ? p.text : "")),
  );
  const suggerite = props.domandeSuggerite.filter((q) => !chiesto.has(q));

  useEffect(() => {
    // All'apertura non scorriamo: il benvenuto della guida deve restare visibile.
    if (messages.length === 0) return;
    fondo.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  function invia(testo: string) {
    const t = testo.trim();
    if (!t || occupata) return;
    sendMessage({ text: t });
    setInput("");
  }

  return (
    <div
      className="mx-auto flex h-dvh w-full max-w-[480px] flex-col bg-white text-[15px] leading-[1.45] text-stone-900 lg:max-w-none lg:flex-row"
      style={{ ["--accento" as string]: accento }}
    >
      {/* Su computer: a sinistra foto e scheda sempre in vista, a destra la chat. */}
      <SchedaDesktop
        {...props}
        galleria={galleria}
        onApriGalleria={apriGalleria}
        onApriContatto={() => setModulo("contatto")}
        onApriVisita={() => setModulo("visita")}
      />

      <div className="flex min-h-0 flex-1 flex-col lg:w-[440px] lg:flex-none lg:border-l lg:border-stone-200 xl:w-[480px]">
      {props.stanza ? (
        // Pagina di una stanza: si torna alla casa o si passa alla stanza dopo.
        <nav aria-label={t.stanze} className="flex h-14 shrink-0 items-center justify-between gap-2 px-1 lg:border-b lg:border-stone-200 lg:px-3">
          <Link href={conDa(`/${lingua}/i/${slug}`)} className="flex h-11 min-w-0 items-center gap-1 px-2.5 text-sm font-semibold">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d="m15 18-6-6 6-6" /></svg>
            <span className="truncate">{props.titolo}</span>
          </Link>
          <span className="shrink-0 text-[13px] text-stone-700">
            {t.stanzaDi(indiceStanza + 1, props.stanze.length)}
          </span>
          {successiva ? (
            <Link href={linkStanza(successiva.id)} className="flex h-11 min-w-0 items-center gap-1 px-2.5 text-sm font-semibold">
              <span className="truncate">{successiva.nome}</span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d="m9 18 6-6-6-6" /></svg>
            </Link>
          ) : (
            <span className="w-11" />
          )}
        </nav>
      ) : (
        <header className="flex h-14 shrink-0 lg:hidden items-center justify-between pr-3 pl-4">
          <LogoAgenzia nome={props.agenzia} logo={props.logo} className="h-8" />
          <SceltaLingua />
        </header>
      )}

      {messages.length === 0 ? (
        <div className="relative mx-3 h-[136px] shrink-0 lg:hidden [@media(max-height:600px)]:h-[104px] overflow-hidden rounded-2xl bg-[#E9E7E3] text-[13px] text-stone-600">
          {galleria.length > 0 ? (
            <div
              className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
              onScroll={(e) => {
                const el = e.currentTarget;
                setFotoVisibile(Math.round(el.scrollLeft / el.clientWidth));
              }}
              aria-label={t.fotoScorri}
            >
              {galleria.map((f, i) => (
                <button
                  key={f.src}
                  type="button"
                  onClick={() => apriGalleria(i)}
                  aria-label={t.apriFoto(f.didascalia)}
                  className="relative h-full w-full shrink-0 snap-center"
                >
                  <Image
                    src={f.src}
                    alt={f.alt}
                    fill
                    preload={i === 0}
                    sizes="(max-width: 480px) 100vw, 456px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex h-full items-center justify-center">
              {t.fotoPrincipale}
            </div>
          )}
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-[10px] bg-stone-900/80 px-2.5 py-1.5 text-[13px] font-semibold text-white">
            {props.titolo} · {props.localita}
          </span>
          {galleria.length > 1 && (
            <button
              type="button"
              onClick={() => apriGalleria(fotoVisibile)}
              className="absolute right-3 bottom-3 rounded-[10px] bg-stone-900/80 px-2.5 py-1.5 text-[13px] font-semibold text-white"
            >
              {galleria[fotoVisibile]?.didascalia} · {fotoVisibile + 1}/
              {galleria.length}
            </button>
          )}
          {props.demo && (
            <span className="pointer-events-none absolute top-3 right-3 rounded-[10px] bg-white/90 px-2 py-1 text-[11px] font-bold tracking-wide text-stone-700">
              {t.immobileDiProva}
            </span>
          )}
        </div>
      ) : (
        // Durante la chat la testata diventa una riga con miniatura, per lasciare spazio ai messaggi.
        <button
          type="button"
          disabled={galleria.length === 0}
          onClick={() => apriGalleria(0)}
          className="mx-3 flex h-16 shrink-0 items-center gap-3 rounded-2xl bg-stone-100 p-2 pr-3.5 text-left lg:hidden"
        >
          <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-[#E9E7E3]">
            {galleria[0] && (
              <Image
                src={galleria[0].src}
                alt=""
                fill
                sizes="48px"
                className="object-cover"
              />
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">
              {props.titolo} · {props.localita}
            </span>
            {props.demo && (
              <span className="text-[11px] font-bold tracking-wide text-stone-600">
                {t.immobileDiProva}
              </span>
            )}
          </span>
          {galleria.length > 0 && (
            <span className="text-[13px] font-semibold">
              {t.fotoConto(galleria.length)}
            </span>
          )}
        </button>
      )}

      <button
        type="button"
        onClick={() => setSchedaAperta(true)}
        className="mx-3 mt-2.5 flex h-[52px] shrink-0 items-center lg:hidden gap-2.5 rounded-[14px] border border-stone-200 bg-white px-3.5 text-left"
      >
        <span className="text-[17px] font-bold text-[var(--accento)]">
          {props.prezzo}
        </span>
        <span className="flex-1 text-[13px] text-stone-700">
          {props.riassunto}
        </span>
        <span className="flex items-center gap-0.5 text-[13px] font-semibold">
          {t.scheda}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </span>
      </button>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3.5 pb-2 lg:px-5 lg:pt-5">
        <div className="flex min-h-full flex-col justify-end gap-2.5">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--accento)] text-white">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
            </span>
            <span className="text-xs text-stone-700">
              <strong className="text-stone-900">{props.guida}</strong> ·{" "}
              {t.assistenteDi(props.agenzia)}
            </span>
          </div>
          {props.stanza ? (
            // Il testo della stanza si mostra così com'è stato approvato: nessuna chiamata all'AI.
            <div className="flex max-w-[92%] flex-col gap-1 self-start">
              <div className="rounded-[4px_16px_16px_16px] bg-stone-100 px-3.5 py-2.5 whitespace-pre-line">
                {props.stanza.racconto}
              </div>
              <span className="pl-1 text-[11px] text-stone-600">{t.testoApprovatoDa(props.agenzia)}</span>
            </div>
          ) : (
            <>
            <div className="max-w-[90%] self-start rounded-[4px_16px_16px_16px] bg-stone-100 px-3.5 py-2.5">
              {props.saluto.presentati}{" "}
              {props.presentazione ? (
                <>
                  {/* Sul telefono la presentazione parte chiusa: "Fai il giro" e le domande restano in vista. */}
                  <span className="hidden lg:inline">{props.saluto.invito}</span>
                  <button
                    type="button"
                    onClick={() => setPresentazioneAperta((a) => !a)}
                    aria-expanded={presentazioneAperta}
                    aria-controls="presentazione"
                    className="-mb-1 flex h-8 items-center gap-1 font-semibold text-[var(--accento)] lg:hidden"
                  >
                    {presentazioneAperta ? t.chiudiPresentazione : t.leggiPresentazione}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={presentazioneAperta ? "-rotate-90" : "rotate-90"}><path d="m9 18 6-6-6-6" /></svg>
                  </button>
                </>
              ) : (
                props.saluto.invito
              )}
            </div>
            {props.presentazione && (
              <div
                id="presentazione"
                className={`max-w-[90%] self-start rounded-[4px_16px_16px_16px] bg-stone-100 px-3.5 py-2.5 whitespace-pre-line ${presentazioneAperta ? "" : "hidden lg:block"}`}
              >
                {props.presentazione}
              </div>
            )}
            </>
          )}

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-stone-700">
              {t.faiIlGiro}
            </span>
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
              {props.stanze.map(({ id, nome }) => (
                <Link
                  key={id}
                  href={linkStanza(id)}
                  aria-current={id === props.stanza?.id ? "page" : undefined}
                  className="flex h-9 shrink-0 items-center rounded-full bg-stone-100 px-3 text-[13px] font-semibold aria-[current=page]:bg-[var(--accento)] aria-[current=page]:text-white"
                >
                  {nome}
                </Link>
              ))}
            </div>
          </div>

          {messages.map((m) => {
            // Il bottone di contatto va dopo la risposta, una volta sola per messaggio.
            const mostraContatto = m.parts.some(
              (p) =>
                (p.type === "tool-apri_contatto" ||
                  p.type === "tool-segnala_domanda") &&
                p.state === "output-available",
            );
            const mostraVisita = m.parts.some(
              (p) => p.type === "tool-apri_visita" && p.state === "output-available",
            );
            return (
              <Fragment key={m.id}>
                {m.parts.map((part, i) => {
                  if (part.type !== "text" || !part.text.trim()) return null;
                  return (
                    <div
                      key={i}
                      className={
                        m.role === "user"
                          ? "max-w-[82%] self-end rounded-[16px_4px_16px_16px] bg-[var(--accento)] px-3.5 py-2.5 whitespace-pre-wrap text-white"
                          : "max-w-[90%] self-start rounded-[4px_16px_16px_16px] bg-stone-100 px-3.5 py-2.5 whitespace-pre-wrap"
                      }
                    >
                      {part.text}
                    </div>
                  );
                })}
                {mostraVisita && (
                  <>
                  <div className="max-w-[90%] self-start rounded-[4px_16px_16px_16px] bg-stone-100 px-3.5 py-2.5">
                    {t.proponiVisita(props.agente)}
                  </div>
                  <div className="flex flex-wrap gap-2 self-start">
                    <button
                      type="button"
                      onClick={() => setModulo("visita")}
                      className="flex h-11 shrink-0 items-center rounded-full bg-[var(--accento)] px-[18px] text-sm font-semibold text-white"
                    >
                      {t.chiediVisita}
                    </button>
                    <BottoneWhatsapp {...props} />
                  </div>
                  </>
                )}
                {mostraContatto && !mostraVisita && (
                  <button
                    type="button"
                    onClick={() => setModulo("contatto")}
                    className="flex h-11 shrink-0 items-center self-start rounded-full bg-[var(--accento)] px-[18px] text-sm font-semibold text-white"
                  >
                    {t.lasciaDatiA(props.agente)}
                  </button>
                )}
              </Fragment>
            );
          })}

          {status === "submitted" && (
            <div
              className="self-start rounded-[4px_16px_16px_16px] bg-stone-100 px-3.5 py-2.5 text-stone-500"
              aria-live="polite"
            >
              {t.staScrivendo(props.guida)}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex max-w-[90%] flex-col items-start gap-2 self-start rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950"
            >
              {messaggioErrore(error) ??
                t.erroreChat(props.agente)}
              <button
                type="button"
                onClick={() => setModulo("contatto")}
                className="flex h-11 shrink-0 items-center rounded-full bg-[var(--accento)] px-[18px] text-sm font-semibold text-white"
              >
                {t.lasciaDatiA(props.agente)}
              </button>
            </div>
          )}

          <div ref={fondo} />
        </div>
      </div>

      {messages.length === 0 && suggerite.length > 0 && (
        // Domande suggerite in una riga scorrevole sopra il campo, così non spingono via il benvenuto.
        <div className="flex shrink-0 gap-1.5 overflow-x-auto border-t border-stone-200 px-3 pt-2.5 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible">
          {suggerite.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => invia(q)}
              className="h-10 shrink-0 rounded-full border-[1.5px] border-[var(--accento)] bg-white px-3.5 text-sm font-semibold whitespace-nowrap text-[var(--accento)] hover:bg-stone-50"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <form
        className={`flex shrink-0 items-center gap-2 px-3 pt-2.5 pb-1 ${messages.length === 0 && suggerite.length > 0 ? "" : "border-t border-stone-200"}`}
        onSubmit={(e) => {
          e.preventDefault();
          invia(input);
        }}
      >
        <label htmlFor="domanda" className="sr-only">
          {t.scriviDomanda}
        </label>
        <input
          id="domanda"
          type="text"
          autoComplete="off"
          value={input}
          onChange={(e) => setInput(e.currentTarget.value)}
          placeholder={props.stanza ? t.chiediStanza : t.chiediCasa}
          className="h-[46px] min-w-0 flex-1 rounded-full border border-stone-300 bg-white px-4 text-base outline-none focus:border-[var(--accento)]"
        />
        <button
          type="submit"
          aria-label={t.invia}
          disabled={occupata || !input.trim()}
          className="flex size-[46px] shrink-0 items-center justify-center rounded-full bg-[var(--accento)] text-white disabled:opacity-50"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
        </button>
      </form>
      {/* Su computer visita e WhatsApp stanno anche nella scheda a sinistra. */}
      <div className="mb-3 flex shrink-0 items-center justify-center gap-0.5 px-1 pt-1">
        <button
          type="button"
          onClick={() => setModulo("visita")}
          className="flex h-11 shrink-0 items-center rounded-full px-2.5 text-[13px] font-semibold text-[var(--accento)] hover:bg-stone-100"
        >
          {t.chiediVisita}
        </button>
        <BottoneWhatsapp {...props} compatto />
        <button
          type="button"
          onClick={() => setModulo("contatto")}
          aria-label={t.lasciaDatiA(props.agente)}
          className="h-11 shrink-0 rounded-full px-2.5 text-[13px] font-semibold text-[var(--accento)] hover:bg-stone-100"
        >
          {t.lasciaDati}
        </button>
      </div>
      </div>

      {schedaAperta && (
        <Foglio titolo={t.schedaImmobile} onChiudi={() => setSchedaAperta(false)}>
          <div className="grid grid-cols-2 gap-2">
            {props.dati.map((d) => (
              <div key={d.k} className="flex flex-col rounded-[10px] bg-stone-100 px-3 py-2.5">
                <span className="text-xs text-stone-600">{d.k}</span>
                <span className="font-bold">{d.v}</span>
              </div>
            ))}
          </div>
          <span className="text-xs text-stone-700">{props.verificato}</span>
        </Foglio>
      )}

      {galleriaAperta && (
        <Foglio titolo={t.foto} largo onChiudi={() => setGalleriaAperta(false)}>
          {galleria.map((f, i) => (
            <figure key={f.src} id={`foto-${i}`} className="m-0 scroll-mt-14 flex flex-col gap-1.5">
              <Image
                src={f.src}
                alt={f.alt}
                width={1200}
                height={800}
                sizes="(max-width: 480px) 100vw, (max-width: 1023px) 440px, 860px"
                className="w-full rounded-2xl"
              />
              <figcaption className="text-[13px] font-semibold text-stone-700">
                {f.didascalia}
              </figcaption>
            </figure>
          ))}
        </Foglio>
      )}

      {modulo && (
        <Foglio titolo={modulo === "visita" ? t.chiediVisita : t.contatta(props.agente)} onChiudi={() => setModulo(null)}>
          <ModuloContatto
            slug={slug}
            da={props.da}
            agente={props.agente}
            agenzia={props.agenzia}
            valuta={props.valuta}
            precompilati={precompilati}
            visita={modulo === "visita"}
            onChiudi={() => setModulo(null)}
          />
        </Foglio>
      )}
    </div>
  );
}

function Foglio({
  titolo,
  largo = false,
  onChiudi,
  children,
}: {
  titolo: string;
  /** Su computer la finestra è più larga (galleria foto). */
  largo?: boolean;
  onChiudi: () => void;
  children: React.ReactNode;
}) {
  const lingua = useLingua();
  // Chiudi con Esc: su computer è il gesto che ci si aspetta.
  useEffect(() => {
    function tasto(e: KeyboardEvent) {
      if (e.key === "Escape") onChiudi();
    }
    window.addEventListener("keydown", tasto);
    return () => window.removeEventListener("keydown", tasto);
  }, [onChiudi]);

  return (
    <div
      className="fixed inset-0 z-10 flex flex-col justify-end bg-stone-900/50 lg:items-center lg:justify-center lg:p-8"
      onClick={onChiudi}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titolo}
        onClick={(e) => e.stopPropagation()}
        // Gli angoli arrotondati stanno sul contenitore esterno, che taglia anche la barra di
        // scorrimento; scorre solo il riquadro interno.
        className={`mx-auto flex max-h-[90dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[20px] bg-white lg:rounded-[20px] ${largo ? "lg:max-w-[920px]" : "lg:max-w-[520px]"}`}
      >
        <div className="flex min-h-0 flex-col gap-3.5 overflow-y-auto px-5 pt-3 pb-7 lg:px-7">
          <div className="sticky -top-3 z-10 -mt-3 flex items-center justify-between bg-white pt-3 pb-1">
            <h2 className="m-0 text-lg font-bold">{titolo}</h2>
            <button
              type="button"
              onClick={onChiudi}
              aria-label={testiPagina(lingua).chiudi}
              className="flex size-11 items-center justify-center rounded-full bg-stone-100"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
