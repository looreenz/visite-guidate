"use client";

import { useLingua } from "@/components/i18n/Lingua";
import { testiPannello } from "@/lib/i18n/pannello";

/** I testi del pannello nella lingua scelta, per i componenti client. */
export function useTesti() {
  return testiPannello(useLingua());
}
