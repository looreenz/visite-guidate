"use client";

import { useEffect } from "react";

/** Gli immobili già segnalati da questa scheda: passare da una stanza all'altra non riconta. */
const segnalati = new Set<string>();

/** Avvisa il server che la guida è stata aperta. Non scrive niente nel dispositivo. */
export function ContaApertura({ slug }: { slug: string }) {
  useEffect(() => {
    if (segnalati.has(slug)) return;
    segnalati.add(slug);
    fetch("/api/apertura", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
      keepalive: true,
    }).catch(() => {});
  }, [slug]);
  return null;
}
