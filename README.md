# Visite guidate

Pilota della guida AI per la visita di un immobile: chi visita scansiona un QR, apre la pagina dell'immobile e fa domande a una guida AI che risponde solo dai dati verificati dall'agenzia.

Questo primo passo contiene **una sola pagina**: l'immobile di prova con la chat, nel layout chat-first del design della Fase A.

## Avvio in locale

```bash
npm install
cp .env.example .env.local   # poi inserire AI_GATEWAY_API_KEY
npm run dev
```

Poi aprire http://localhost:3000 (porta direttamente a `/i/casa-demo`).

Senza chiave la pagina funziona, ma la chat risponde con un messaggio d'errore.

Il piano gratuito di Vercel non include né Haiku 5.5 né la zero data retention. Con la modalità demo attiva (vedi sotto) non serve altro. Quando sarà spenta, per provare la chat senza comprare credito, in `.env.local` si possono impostare `GUIDA_MODELLO_LOCALE=amazon/nova-2-lite` e `GUIDA_ZDR_LOCALE=off`. Valgono solo con `npm run dev`; il limite è di 5 richieste al minuto.

## Dove stanno le cose

| Cosa | File |
| --- | --- |
| Dati dell'immobile di prova | `data/immobili/casa-demo.json` |
| Regole della guida (prompt) e impostazioni del modello | `src/lib/guida.ts` |
| Endpoint della chat e strumenti | `src/app/api/chat/route.ts` |
| Pagina immobile | `src/app/i/[slug]/page.tsx` |
| Interfaccia chat-first | `src/components/GuidaChat.tsx` |

## La guida

> **Modalità demo attiva.** Ora la guida usa `amazon/nova-2-lite` senza zero data retention, anche online, per restare nel piano gratuito di Vercel (5 richieste al minuto). È solo per prove interne: non scrivere dati personali in chat. Prima di aprirla a visitatori reali, acquistare credito AI Gateway e mettere `MODALITA_DEMO` a `false` in `src/lib/guida.ts`. I punti qui sotto descrivono la configurazione definitiva.

- Modello: **Claude Haiku 5.5** tramite Vercel AI Gateway (`anthropic/claude-haiku-5.5`).
- Inferenza in **UE**: ogni richiesta ha `inferenceRegion: { scope: 'zone', geoRegion: 'eu' }`. Se il Gateway non può servirla in UE la richiesta fallisce, non va altrove. In più `zeroDataRetention` e `disallowPromptTraining`.
- **Nessuna temperature**: Haiku 5.5 accetta solo quella predefinita; la precisione è nel prompt.
- Risponde solo da campi fissi, note e testi delle stanze approvati. Se un dato manca dice "Non ho questa informazione, la chiedo a [agente]" e chiama `segnala_domanda`.
- Strumenti: `segnala_domanda` (per ora scrive solo nel log del server) e `apri_contatto` (mostra il bottone per lasciare i dati).
- Massimo 4 frasi per risposta, 400 token in uscita, 30 messaggi per conversazione.

## Non ancora fatto

Supabase, pagina stanza e QR, modulo di contatto, limiti anti-abuso con Upstash, script delle 30 domande di test, più lingue.
