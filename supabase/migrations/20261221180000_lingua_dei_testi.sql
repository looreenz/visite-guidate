-- Ogni immobile ha una lingua originale: quella in cui l'agenzia scrive e approva i suoi
-- testi (titolo, scheda, stanze, presentazione). Le altre due lingue le scrive l'AI.
-- Finora l'originale era sempre l'italiano; gli immobili esistenti restano in italiano.

alter table public.property
  add column language text not null default 'it' check (language in ('it', 'es', 'en'));

-- Un testo per lingua è valido se c'è almeno una lingua scritta.
create or replace function public.testo_valido(t jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(t) = 'object'
    and (coalesce(length(trim(t ->> 'it')), 0) > 0
      or coalesce(length(trim(t ->> 'es')), 0) > 0
      or coalesce(length(trim(t ->> 'en')), 0) > 0);
$$;

create or replace function public.lingua_immobile(immobile uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce((select language from public.property where id = immobile), 'it');
$$;

-- I dati verificati sono quelli nella lingua originale: una traduzione aggiunta o
-- corretta non toglie la verifica della scheda.
create or replace function public.scheda_da_riverificare()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  l text := public.lingua_immobile(new.property_id);
begin
  if new.verified_at is not distinct from old.verified_at
     and (new.price_amount, new.price_currency, new.monthly_fees_amount,
          new.monthly_fees_currency, new.surface_m2, new.rooms_count, new.floor -> l,
          new.has_elevator, new.energy_class, new.year_built, new.heating -> l,
          new.availability -> l, new.notes -> l)
       is distinct from
         (old.price_amount, old.price_currency, old.monthly_fees_amount,
          old.monthly_fees_currency, old.surface_m2, old.rooms_count, old.floor -> l,
          old.has_elevator, old.energy_class, old.year_built, old.heating -> l,
          old.availability -> l, old.notes -> l)
  then
    new.verified_at := null;
    new.verified_by := null;
  end if;
  return new;
end;
$$;

-- La presentazione va riapprovata quando cambiano i dati della scheda o le stanze nella
-- lingua originale, non quando cambia solo una traduzione.
create or replace function public.presentazione_da_riapprovare_se_cambia()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  l text := public.lingua_immobile(new.property_id);
  cambiata boolean;
begin
  if tg_table_name = 'room' then
    cambiata := (new.name -> l, new.story -> l) is distinct from (old.name -> l, old.story -> l);
  else
    cambiata := (new.price_amount, new.price_currency, new.monthly_fees_amount,
                 new.monthly_fees_currency, new.surface_m2, new.rooms_count, new.floor -> l,
                 new.has_elevator, new.energy_class, new.year_built, new.heating -> l,
                 new.availability -> l, new.notes -> l)
      is distinct from
                (old.price_amount, old.price_currency, old.monthly_fees_amount,
                 old.monthly_fees_currency, old.surface_m2, old.rooms_count, old.floor -> l,
                 old.has_elevator, old.energy_class, old.year_built, old.heating -> l,
                 old.availability -> l, old.notes -> l);
  end if;
  if cambiata then
    update public.property
    set overview_approved_at = null
    where id = new.property_id
      and overview_approved_at is not null;
  end if;
  return null;
end;
$$;

drop trigger presentazione_da_riapprovare on public.fact_sheet;
create trigger presentazione_da_riapprovare after update on public.fact_sheet
  for each row execute function public.presentazione_da_riapprovare_se_cambia();

drop trigger presentazione_da_riapprovare on public.room;
create trigger presentazione_da_riapprovare after update on public.room
  for each row execute function public.presentazione_da_riapprovare_se_cambia();
