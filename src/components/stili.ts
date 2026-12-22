/**
 * Pulsanti, campi ed etichette, uguali tra sito e pannello (usabili sia dal server sia dal
 * browser). Colori e angoli vengono da src/app/globals.css, dove stanno anche i pezzi fatti di
 * sole classi: `scheda`, `pastiglia`, `riquadro-dato`, `fumetto-guida`, `fumetto-visitatore`.
 */
const VARIANTI = {
  primario: "bg-azione text-su-azione hover:bg-azione-hover",
  secondario: "border border-bordo-campo bg-superficie text-testo-etichetta hover:bg-superficie-media",
  /** Come il secondario ma più leggero, accanto a un pulsante principale sulle pagine pubbliche. */
  contorno: "border border-bordo-campo bg-superficie text-testo hover:bg-superficie-tenue",
  pericolo: "border border-errore-bordo-forte bg-superficie text-errore-testo hover:bg-errore-fondo",
  /** Sopra un fondo pieno del colore di marca. */
  risalto: "bg-risalto text-su-risalto hover:bg-risalto-hover",
} as const;

const FORME = {
  /** Pannello. */
  controllo: "h-11 gap-2 rounded-controllo px-4 text-sm disabled:opacity-50",
  /** Pagina dell'immobile. */
  pillola: "h-11 shrink-0 gap-1.5 rounded-full px-[18px] text-sm",
  /** In fondo ai moduli, largo quanto il modulo. */
  invio: "h-12 rounded-full disabled:opacity-60",
  /** Pagina per le agenzie. */
  grande: "h-[52px] rounded-controllo px-[26px] disabled:opacity-60",
} as const;

export type Variante = keyof typeof VARIANTI;
export type Forma = keyof typeof FORME;

export const stileBottone = (variante: Variante = "primario", forma: Forma = "controllo") =>
  `inline-flex items-center justify-center font-semibold ${FORME[forma]} ${VARIANTI[variante]}`;

const campo = "w-full rounded-controllo bg-superficie text-base text-testo outline-none focus:ring-2";
const campoBordo = `${campo} border border-bordo-campo focus:border-accento focus:ring-accento/20 aria-[invalid=true]:border-errore-campo`;

/** Campo su una riga, nel pannello. */
export const stileCampo = `${campoBordo} h-11 px-3`;
/** Campo su più righe, nel pannello. */
export const stileTesto = `${campoBordo} px-3 py-2.5`;
/** Campo più alto, nei moduli per i visitatori. */
export const stileCampoGrande = `${campoBordo} h-12 px-3.5`;
/** Campo senza bordo, sopra un fondo pieno del colore di marca. */
export const stileCampoSuAccento = `${campo} h-12 border-0 px-3.5 placeholder:text-testo-segnaposto focus:ring-risalto aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-errore-bordo-forte`;

/** Il nome di un campo, con il campo sotto. */
export const stileEtichetta = "flex flex-col gap-1.5 text-sm font-semibold text-testo-etichetta";
export const stileEtichettaSuAccento = "flex flex-col gap-1.5 text-sm font-medium text-su-accento-tenue";
