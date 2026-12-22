import "server-only";

import { createHash } from "node:crypto";
import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { LINGUA_BASE, type Lingua } from "./i18n/lingue";
import { testiPagina } from "./i18n/pagina";

/**
 * Limiti anti-abuso su Upstash Redis (database in UE, collegato dal Marketplace di Vercel).
 *
 * Senza le variabili di Upstash (in locale, o prima di collegare il database) i limiti sono
 * spenti e tutto passa. Se Redis non risponde in tempo, o dà errore, la richiesta passa lo
 * stesso: meglio un visitatore in più che una pagina bloccata.
 */

// Il Marketplace di Vercel crea KV_REST_API_*; chi collega Upstash a mano usa UPSTASH_REDIS_REST_*.
const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN_REDIS = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const redis = URL_REDIS && TOKEN_REDIS ? new Redis({ url: URL_REDIS, token: TOKEN_REDIS, retry: { retries: 1 } }) : null;

if (!redis && process.env.VERCEL_ENV === "production") {
  console.warn("[limiti] Upstash non configurato: limiti anti-abuso spenti");
}

/** Numero intero da una variabile d'ambiente, o il valore predefinito. */
function numero(nome: string, predefinito: number): number {
  const v = Number.parseInt(process.env[nome] ?? "", 10);
  return Number.isFinite(v) && v > 0 ? v : predefinito;
}

// Una mappa per istanza: chi è già bloccato viene respinto senza chiedere a Redis.
const cache = new Map<string, number>();

function limite(nome: string, richieste: number, finestra: Duration, fissa = false) {
  if (!redis) return null;
  return new Ratelimit({
    redis,
    prefix: `vg:${nome}`,
    limiter: fissa
      ? Ratelimit.fixedWindow(richieste, finestra)
      : Ratelimit.slidingWindow(richieste, finestra),
    ephemeralCache: cache,
    timeout: 1500,
    analytics: false,
  });
}

/**
 * I limiti. I numeri sono pensati per un visitatore vero che fa tante domande su una casa,
 * non per chi automatizza. Quello giornaliero della chat protegge il credito di AI Gateway e
 * si può cambiare su Vercel con LIMITE_CHAT_GIORNO, senza toccare il codice.
 */
const LIMITI = {
  // Chat: messaggi per visitatore (IP), per immobile e per tutto il sito.
  chatIpMinuto: limite("chat:ip:min", 6, "1 m"),
  chatIpOra: limite("chat:ip:ora", 40, "1 h"),
  chatImmobileOra: limite("chat:imm:ora", numero("LIMITE_CHAT_IMMOBILE_ORA", 300), "1 h"),
  chatGiorno: limite("chat:giorno", numero("LIMITE_CHAT_GIORNO", 1000), "1 d", true),
  // Modulo di contatto: invii per visitatore e per immobile.
  contattoIp: limite("contatto:ip", 5, "1 h"),
  contattoImmobile: limite("contatto:imm", 40, "1 d"),
  // Aperture della guida: largo, perché in una visita di gruppo tutti usano lo stesso Wi-Fi.
  aperturaIp: limite("apertura:ip", 60, "1 h"),
  // Login del pannello: richieste di link per visitatore e per indirizzo email.
  accessoIp: limite("accesso:ip", 10, "15 m"),
  accessoEmail: limite("accesso:email", 3, "15 m"),
  // Modulo "Voglio provarlo" della pagina per le agenzie.
  provaIp: limite("prova:ip", 5, "1 h"),
};

export type NomeLimite = keyof typeof LIMITI;

export type Verifica = { ok: true } | { ok: false; nome: NomeLimite; riprovaTraSecondi: number };

/**
 * Conta una richiesta su tutti i limiti indicati, ciascuno con la sua chiave. Si ferma al
 * primo superato, così un visitatore bloccato non consuma il limite giornaliero del sito.
 */
export async function verifica(
  controlli: [nome: NomeLimite, chiave: string][],
): Promise<Verifica> {
  for (const [nome, chiave] of controlli) {
    const rl = LIMITI[nome];
    if (!rl) continue;
    try {
      const r = await rl.limit(chiave);
      if (r.reason === "timeout") {
        // Redis lento: inutile aspettarlo anche per gli altri limiti.
        console.error(`[limiti] ${nome}: Redis non ha risposto in tempo, richiesta lasciata passare`);
        return { ok: true };
      }
      if (!r.success) {
        return {
          ok: false,
          nome,
          riprovaTraSecondi: Math.max(1, Math.ceil((r.reset - Date.now()) / 1000)),
        };
      }
    } catch (e) {
      console.error(`[limiti] ${nome}: Redis non disponibile, richiesta lasciata passare`, e);
      return { ok: true };
    }
  }
  return { ok: true };
}

/**
 * Impronta dell'indirizzo IP del visitatore: in Redis non finisce l'IP in chiaro.
 * Su Vercel x-forwarded-for e x-real-ip li scrive la piattaforma, il client non può falsarli.
 */
export function impronta(intestazioni: Headers): string {
  const ip =
    intestazioni.get("x-real-ip") ||
    intestazioni.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "sconosciuto";
  return createHash("sha256").update(`visite-guidate:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Vero la prima volta che un visitatore apre un immobile nelle ultime 24 ore, per contare le
 * persone e non i ricaricamenti. Browser e IP diventano un'impronta legata a quell'immobile, che
 * si cancella da sola dopo un giorno. Senza Redis vale sempre vero.
 */
export async function primaVoltaOggi(intestazioni: Headers, immobileId: string): Promise<boolean> {
  if (!redis) return true;
  const chi = createHash("sha256")
    .update(`${impronta(intestazioni)}:${intestazioni.get("user-agent") ?? ""}:${immobileId}`)
    .digest("hex")
    .slice(0, 32);
  try {
    return (await redis.set(`vg:apertura:${chi}`, 1, { nx: true, ex: 86_400 })) === "OK";
  } catch (e) {
    console.error("[limiti] apertura: Redis non disponibile", e);
    return true;
  }
}

/** Impronta di un'email, per lo stesso motivo. */
export function improntaEmail(email: string): string {
  return createHash("sha256").update(`visite-guidate:${email.toLowerCase()}`).digest("hex").slice(0, 32);
}

/** "tra 3 minuti", "tra un'ora"... per i messaggi ai visitatori, nella loro lingua. */
export function traQuanto(secondi: number, lingua: Lingua = LINGUA_BASE): string {
  const t = testiPagina(lingua).traQuanto;
  if (secondi < 60) return t.secondi;
  const minuti = Math.ceil(secondi / 60);
  if (minuti === 1) return t.minuto;
  if (minuti < 60) return t.minuti(minuti);
  const ore = Math.round(minuti / 60);
  if (ore <= 1) return t.ora;
  if (ore < 24) return t.ore(ore);
  return t.domani;
}
