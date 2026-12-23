import type { CSSProperties } from "react";

/**
 * I colori della pagina dell'immobile seguono quello dell'agenzia: marca e pulsante principale.
 * Tutto il resto viene dai valori in src/app/globals.css.
 */
export function coloriAgenzia(colore: string): CSSProperties {
  const hover = `color-mix(in oklab, ${colore} 90%, white)`;
  return {
    "--accento": colore,
    "--accento-hover": hover,
    "--azione": colore,
    "--azione-hover": hover,
  } as CSSProperties;
}
