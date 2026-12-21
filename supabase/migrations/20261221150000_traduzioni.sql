-- Traduzioni (es, en) dei testi dell'agenzia: le scrive il pannello con l'AI quando un
-- testo viene approvato. I dati verificati sono quelli italiani: una traduzione aggiunta o
-- corretta non deve togliere la verifica della scheda né l'approvazione della presentazione.
-- I trigger ora confrontano solo il testo italiano dei campi per lingua.

create or replace function public.scheda_da_riverificare()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.verified_at is not distinct from old.verified_at
     and (new.price_amount, new.price_currency, new.monthly_fees_amount,
          new.monthly_fees_currency, new.surface_m2, new.rooms_count, new.floor -> 'it',
          new.has_elevator, new.energy_class, new.year_built, new.heating -> 'it',
          new.availability -> 'it', new.notes -> 'it')
       is distinct from
         (old.price_amount, old.price_currency, old.monthly_fees_amount,
          old.monthly_fees_currency, old.surface_m2, old.rooms_count, old.floor -> 'it',
          old.has_elevator, old.energy_class, old.year_built, old.heating -> 'it',
          old.availability -> 'it', old.notes -> 'it')
  then
    new.verified_at := null;
    new.verified_by := null;
  end if;
  return new;
end;
$$;

drop trigger presentazione_da_riapprovare on public.fact_sheet;
create trigger presentazione_da_riapprovare after update on public.fact_sheet
  for each row
  when ((new.price_amount, new.price_currency, new.monthly_fees_amount,
         new.monthly_fees_currency, new.surface_m2, new.rooms_count, new.floor -> 'it',
         new.has_elevator, new.energy_class, new.year_built, new.heating -> 'it',
         new.availability -> 'it', new.notes -> 'it')
        is distinct from
        (old.price_amount, old.price_currency, old.monthly_fees_amount,
         old.monthly_fees_currency, old.surface_m2, old.rooms_count, old.floor -> 'it',
         old.has_elevator, old.energy_class, old.year_built, old.heating -> 'it',
         old.availability -> 'it', old.notes -> 'it'))
  execute function public.presentazione_da_riapprovare();

drop trigger presentazione_da_riapprovare on public.room;
create trigger presentazione_da_riapprovare after update on public.room
  for each row
  when ((new.name -> 'it', new.story -> 'it') is distinct from (old.name -> 'it', old.story -> 'it'))
  execute function public.presentazione_da_riapprovare();
