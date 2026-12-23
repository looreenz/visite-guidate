# Visite guidate

Pilota della guida AI per la visita di un immobile: chi visita scansiona un QR, apre la pagina dell'immobile e fa domande a una guida AI che risponde solo dai dati verificati dall'agenzia.

C'è la pagina dell'immobile con la chat, nel layout chat-first del design della Fase A, il modulo "Lascia i tuoi dati" e il pannello agenzia (`/pannello`): login via email, immobili, scheda dati verificata, stanze, foto e agenti. Tutto sta su Supabase (regione UE); il contatto arriva all'agente per email con Resend.

## Avvio in locale

Il progetto usa [pnpm](https://pnpm.io) (versione fissata in `packageManager` di `package.json`). Se pnpm non c'è, basta `corepack enable` una volta (Corepack è incluso in Node).

```bash
pnpm install
cp .env.example .env.local   # poi inserire le chiavi (vedi sotto)
pnpm dev
```

Poi aprire http://localhost:3000 (porta direttamente a `/i/casa-demo`).

Servono `SUPABASE_URL`, `SUPABASE_SECRET_KEY` e (per il pannello) `SUPABASE_PUBLISHABLE_KEY`: senza, la pagina non si apre. Si può usare il progetto Supabase online oppure uno locale con Docker (`pnpm exec supabase start`, poi `pnpm exec supabase db reset` per schema e casa demo; URL e chiave segreta li stampa `pnpm exec supabase status`).

## Database (Supabase)

- Schema: `supabase/migrations/`. Dati della casa demo: `supabase/seed.sql`.
- Tabelle: `agency`, `agent`, `property`, `fact_sheet` (campi fissi verificati), `room`, `photo`, `lead`. I testi per il visitatore sono per lingua (`{"it": "..."}`), gli importi sono importo + valuta.
- RLS attiva su tutte le tabelle. Il visitatore anonimo non legge niente: pagina e modulo passano dal server con la chiave segreta. Gli utenti del pannello passano dalle policy e vedono solo la propria agenzia (`mia_agenzia()`); agenti e ruoli li gestisce solo il titolare.
- Un immobile è visibile solo se `status = 'online'` e la scheda ha `verified_at`. Delle stanze si mostrano solo quelle approvate.
- Foto: bucket privato `foto`, cartella `{agenzia}/{immobile}/`, servite con URL firmati di 2 ore. Il browser le riduce a 2000 px e le carica direttamente su Supabase con un URL firmato di caricamento. Le foto della casa demo restano in `public/` (percorso che inizia con `/`).
- I contatti arrivano all'email dell'agente dell'immobile (`agent.email`), altrimenti a `agency.alert_email`.
- Dopo una modifica allo schema: `pnpm exec supabase gen types typescript --local > src/lib/database.types.ts`.

Senza chiave la pagina funziona, ma la chat risponde con un messaggio d'errore.

Il piano gratuito di Vercel non include né Haiku 5.5 né la zero data retention. Con la modalità demo attiva (vedi sotto) non serve altro. Quando sarà spenta, per provare la chat senza comprare credito, in `.env.local` si possono impostare `GUIDA_MODELLO_LOCALE=amazon/nova-2-lite` e `GUIDA_ZDR_LOCALE=off`. Valgono solo con `pnpm dev`; il limite è di 5 richieste al minuto.

## Pannello agenzia

- `/pannello/accesso`: l'agente scrive la sua email e riceve un link (Supabase Auth, mailer di Supabase finché Resend non ha un dominio verificato). Accesso solo su invito: il link parte solo se l'email è in `agent.email`. Al primo accesso `collega_agente()` lega l'utente a quell'agente.
- Il link va aperto nello stesso browser in cui è stato chiesto (flusso PKCE).
- In Supabase, **Authentication > URL Configuration**: Site URL di produzione e, tra i Redirect URLs, `https://<dominio>/**`, `https://*-<team>.vercel.app/**` per le anteprime e `http://localhost:3000/**`.
- Se un dato della scheda cambia dopo la verifica, la verifica decade (trigger nel database) e la pagina pubblica resta sospesa finché non viene confermata di nuovo.
- Le stanze arrivano alla guida solo dopo l'approvazione; cambiare il testo toglie l'approvazione.
- In locale le email di accesso si leggono in Mailpit (http://127.0.0.1:54324).

## Report per il proprietario

- Nella scheda «Report» di un immobile l'agente prepara un foglio per chi gli ha affidato la casa: aperture della guida, argomenti delle domande, contatti e visite. Si stampa o si salva in PDF dal browser; il messaggio di accompagnamento si copia o si apre in WhatsApp o nell'email. Non parte niente in automatico.
- I conteggi stanno in `property_stat`: un totale per immobile, giorno e argomento. L'argomento si ricava da parole chiave (`src/lib/argomenti.ts`), senza AI; il testo delle domande non si salva. Dopo aver aggiunto un argomento serve una migrazione (vincolo su `kind`).
- Una persona vale una volta al giorno: l'impronta di IP e browser resta in Redis per 24 ore. Senza Upstash (in locale) conta ogni apertura.
- Non si contano i bot, le anteprime di Vercel e chi ha fatto l'accesso al pannello nello stesso browser.

## Lingue (italiano, spagnolo, inglese)

- Le pagine pubbliche (pagina dell'immobile, stanze, privacy, pagina per le agenzie) stanno sotto `src/app/[lingua]/`: `/it/...`, `/es/...`, `/en/...`.
- Gli indirizzi senza lingua (`/`, `/i/{slug}`, quelli dei QR già stampati) restano validi: `src/proxy.ts` mostra la versione nella lingua scelta prima dal visitatore (cookie `lingua`) o, se non c'è, in quella del browser; chi non ha né italiano né spagnolo né inglese vede l'inglese.
- Testi dell'interfaccia: `src/lib/i18n/pagina.ts` e `src/lib/i18n/landing.ts`; l'informativa privacy ha le tre versioni nella sua pagina (fa fede l'italiano).
- Testi dell'agenzia (titolo, scheda, stanze, presentazione...): ogni immobile ha una lingua originale (`property.language`, scelta alla creazione e modificabile in «Dati principali»), quella in cui l'agenzia scrive e approva. Si mostra la traduzione se c'è nel campo per lingua, altrimenti l'originale. La guida risponde nella lingua in cui scrive il visitatore; le domande senza risposta arrivano nel pannello tradotte nella lingua originale.
- Le traduzioni le scrive l'AI nel pannello (`src/lib/pannello/traduzioni.ts`) quando l'agenzia verifica la scheda, approva una stanza o la presentazione, e quando salva titolo, domande suggerite e didascalie. Traducono dalla lingua originale verso le altre due. Si rileggono e correggono nel riquadro «Traduzioni»; se l'AI non risponde, c'è «Traduci ora». Se cambia il testo originale, le sue traduzioni si cancellano e si rifanno alla prossima approvazione. I trigger del database (verifica e approvazione) guardano solo la lingua originale.
- Il pannello dell'agenzia ha le stesse tre lingue, senza cambiare indirizzi: la lingua si sceglie nel menu (cookie `lingua_pannello`), altrimenti è quella del browser. Testi in `src/lib/i18n/pannello.ts`; nel server `pannelloIn()` (`src/lib/pannello/lingua.ts`), nel browser `useTesti()`. I fogli con il QR e la risposta per i portali hanno una lingua a parte, scelta in «Link e QR» (`src/lib/i18n/fogli.ts`).
- Traduzioni della casa demo: `supabase/traduzioni-casa-demo.sql` (in locale parte con `db reset`).

## Dove stanno le cose

| Cosa | File |
| --- | --- |
| Schema e dati della casa demo | `supabase/migrations/`, `supabase/seed.sql` |
| Lettura dell'immobile dal database | `src/lib/immobile.ts` |
| Modulo di contatto e invio email | `src/components/ModuloContatto.tsx`, `src/app/i/[slug]/azioni.ts` |
| Regole della guida (prompt) e impostazioni del modello | `src/lib/guida.ts` |
| Endpoint della chat | `src/app/api/chat/route.ts` |
| Risposta della guida e strumenti | `src/lib/rispostaGuida.ts` |
| Prova automatica della guida | `prove/` |
| Riconoscimento della richiesta di visita in chat | `src/lib/visitaInChat.ts` |
| Pagina immobile | `src/app/i/[slug]/page.tsx` |
| Interfaccia chat-first | `src/components/GuidaChat.tsx` |
| Pannello agenzia (pagine e azioni) | `src/app/pannello/` |
| Conteggi per il report al proprietario | `src/lib/statistiche.ts`, `src/lib/argomenti.ts` |
| Report per il proprietario | `src/app/pannello/report/[id]/page.tsx`, `src/lib/pannello/report.ts` |
| Limiti anti-abuso (Upstash) | `src/lib/limiti.ts` |
| Sessione del pannello e accesso | `src/lib/supabase/sessione.ts`, `src/lib/pannello/accesso.ts`, `src/proxy.ts` |

## La guida

> **Modalità demo attiva.** Ora la guida usa `amazon/nova-2-lite` senza zero data retention, anche online, per restare nel piano gratuito di Vercel (5 richieste al minuto). È solo per prove interne: non scrivere dati personali in chat. Prima di aprirla a visitatori reali, acquistare credito AI Gateway e mettere `MODALITA_DEMO` a `false` in `src/lib/guida.ts`. I punti qui sotto descrivono la configurazione definitiva.

- Modello: **Claude Haiku 5.5** tramite Vercel AI Gateway (`anthropic/claude-haiku-5.5`).
- Inferenza in **UE**: ogni richiesta ha `inferenceRegion: { scope: 'zone', geoRegion: 'eu' }`. Se il Gateway non può servirla in UE la richiesta fallisce, non va altrove. In più `zeroDataRetention` e `disallowPromptTraining`.
- **Nessuna temperature**: Haiku 5.5 accetta solo quella predefinita; la precisione è nel prompt.
- Risponde solo da campi fissi, note e testi delle stanze approvati. Se un dato manca dice "Non ho questa informazione, la chiedo a [agente]" e chiama `segnala_domanda`.
- Strumenti: `segnala_domanda` (salva la domanda per l'agenzia), `apri_contatto` (mostra il bottone per lasciare i dati) e `apri_visita` (mostra il bottone per proporre giorno e ora di una visita; non la fissa).
- Massimo 4 frasi per risposta, 400 token in uscita, 30 messaggi per conversazione.

## Prova automatica della guida

Controlla che la guida risponda solo con i dati verificati. Le domande sono in `prove/domande.ts`: dati che ci sono, dati che mancano e trabocchetti, ognuna in italiano, spagnolo e inglese, più alcune in cui il visitatore scrive in una lingua diversa da quella della pagina.

| Comando | Cosa fa | Costo |
| --- | --- | --- |
| `pnpm test` | Prova i controlli e il codice della chat con un modello finto. Parte da solo a ogni pull request (`.github/workflows/controlli.yml`) | nessuno |
| `pnpm prova:guida` | Fa le domande al modello vero e scrive `.prova-guida/rapporto.md` con tutte le risposte. Si lancia a mano dopo aver cambiato le regole o il modello; serve `AI_GATEWAY_API_KEY` | circa 0,10 $ e mezz'ora |

- `pnpm prova:guida` usa **lo stesso credito e lo stesso limite di 5 chiamate al minuto della demo online**: non lanciarla durante una demo. Di suo fa al massimo 3 chiamate al minuto (`--ritmo 3`).
- Una risposta già avuta non si richiede finché non cambiano modello, regole, casa o domanda: se si interrompe, riparte da dove era. `--da-capo` le richiede tutte.
- Per farne solo una parte: `--lingua es`, `--solo prezzo,mare`. `--elenco` mostra le domande senza chiamare il modello. `--modello anthropic/claude-haiku-5.5` prova un altro modello (Haiku richiede credito acquistato).
- I controlli sono regole fisse: lingua, numeri che non sono nei dati, temi mai citati dall'agenzia, domanda segnalata quando il dato manca, moduli aperti, lunghezza. Un'invenzione senza numeri e su un tema non previsto può sfuggire: il rapporto va letto.
- La casa della prova (`prove/casa.ts`) ha i testi della casa demo; se cambiano, `pnpm test` lo segnala.

## Limiti anti-abuso

Contati su Upstash Redis (database in UE collegato dal Marketplace di Vercel, variabili `KV_REST_API_URL` e `KV_REST_API_TOKEN`). In Redis va solo un'impronta (hash) dell'IP o dell'email, mai il dato in chiaro.

| Dove | Limite |
| --- | --- |
| Chat, per visitatore (IP) | 6 messaggi al minuto, 40 all'ora |
| Chat, per immobile | 300 messaggi all'ora (`LIMITE_CHAT_IMMOBILE_ORA`) |
| Chat, tutto il sito | 1000 messaggi al giorno (`LIMITE_CHAT_GIORNO`), protegge il credito AI Gateway |
| Modulo di contatto | 5 invii all'ora per visitatore, 40 al giorno per immobile |
| Login del pannello | 10 richieste ogni 15 minuti per visitatore, 3 per indirizzo email |

Quando un limite scatta il visitatore legge un messaggio in italiano e, nella chat, trova il bottone per lasciare i dati all'agente. Senza le variabili di Upstash (in locale) i limiti sono spenti; se Redis non risponde entro 1,5 secondi la richiesta passa.

## Non ancora fatto

Elenco contatti nel pannello, testi delle stanze scritti dall'AI, pagina stanza e QR, riassunto AI del contatto, domande senza risposta salvate, informativa privacy, più lingue.
