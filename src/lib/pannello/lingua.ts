import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { testiPannello } from "@/lib/i18n/pannello";
import { COOKIE_LINGUA_PANNELLO, LOCALE, linguaPreferita, type Lingua } from "@/lib/i18n/lingue";

/**
 * Lingua del pannello: quella scelta nel menu (cookie), altrimenti quella del browser.
 * Una volta per richiesta, per pagine e azioni.
 */
export const linguaPannello = cache(async (): Promise<Lingua> => {
  const [c, h] = await Promise.all([cookies(), headers()]);
  return linguaPreferita(c.get(COOKIE_LINGUA_PANNELLO)?.value, h.get("accept-language"));
});

/** Lingua, testi e formato di date e numeri del pannello. */
export async function pannelloIn() {
  const lingua = await linguaPannello();
  return { lingua, t: testiPannello(lingua), locale: LOCALE[lingua] };
}
