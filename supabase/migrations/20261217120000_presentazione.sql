-- Presentazione dell'immobile: il primo messaggio della guida, al posto della descrizione
-- degli annunci tradizionali. La scrive l'agenzia (con una bozza dell'AI dai soli dati
-- verificati) e la approva; la pagina pubblica la mostra così com'è, senza chiamare l'AI.

alter table public.property
  -- Testo per lingua, per esempio {"it": "..."}. Vuoto finché l'agenzia non lo scrive.
  add column overview jsonb not null default '{}',
  -- Quando l'agenzia l'ha approvata. Solo una presentazione approvata arriva ai compratori.
  add column overview_approved_at timestamptz,
  add constraint property_presentazione_approvata_con_testo
    check (overview_approved_at is null or public.testo_valido(overview));

-- La presentazione racconta i dati della scheda e delle stanze: se cambiano (o una stanza
-- viene tolta), va riletta e approvata di nuovo. Intanto la guida apre con il solo saluto.
create or replace function public.presentazione_da_riapprovare()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.property
  set overview_approved_at = null
  where id = case when tg_op = 'DELETE' then old.property_id else new.property_id end
    and overview_approved_at is not null;
  return null;
end;
$$;

create trigger presentazione_da_riapprovare after update on public.fact_sheet
  for each row
  when ((new.price_amount, new.price_currency, new.monthly_fees_amount,
         new.monthly_fees_currency, new.surface_m2, new.rooms_count, new.floor,
         new.has_elevator, new.energy_class, new.year_built, new.heating,
         new.availability, new.notes)
        is distinct from
        (old.price_amount, old.price_currency, old.monthly_fees_amount,
         old.monthly_fees_currency, old.surface_m2, old.rooms_count, old.floor,
         old.has_elevator, old.energy_class, old.year_built, old.heating,
         old.availability, old.notes))
  execute function public.presentazione_da_riapprovare();

create trigger presentazione_da_riapprovare after update on public.room
  for each row
  when ((new.name, new.story) is distinct from (old.name, old.story))
  execute function public.presentazione_da_riapprovare();

create trigger presentazione_da_riapprovare_stanza_tolta after delete on public.room
  for each row
  execute function public.presentazione_da_riapprovare();
