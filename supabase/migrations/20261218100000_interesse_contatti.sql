-- Domande per capire quanto un contatto è pronto a comprare (tutte facoltative).
-- Con queste risposte il pannello calcola la fascia di interesse (Caldo, Tiepido, Freddo)
-- con regole fisse: vedi src/lib/interesse.ts. Il punteggio non si salva: si ricalcola
-- a ogni lettura, così segue il prezzo attuale dell'immobile.

-- Budget massimo in cifre, nella valuta dell'immobile. La vecchia colonna budget (testo
-- libero) resta per i contatti già arrivati.
alter table public.lead
  add column budget_max numeric(12, 2) check (budget_max > 0 and budget_max < 1000000000);

-- Mutuo: si aggiunge "richiesta in corso".
alter table public.lead drop constraint lead_mortgage_check;
alter table public.lead
  add constraint lead_mortgage_check check (mortgage in ('approvato', 'in_corso', 'si', 'no'));

-- Deve prima vendere una casa per comprare questa?
alter table public.lead add column must_sell boolean;
