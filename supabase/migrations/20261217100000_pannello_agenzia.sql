-- Pannello agenzia: login via email (Supabase Auth) e policy RLS per gli utenti loggati.
--
-- Chi entra nel pannello è un utente di Supabase Auth collegato a una riga di public.agent
-- (agent.auth_user_id). Vede e modifica solo i dati della sua agenzia. Agenti e ruoli li
-- gestisce solo il titolare (role = 'owner'). Il visitatore anonimo continua a non leggere
-- niente: la pagina pubblica passa dal server con la chiave segreta, come prima.

-- Agenzia dell'utente loggato (null se non è collegato a nessun agente).
create or replace function public.mia_agenzia()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select agency_id from public.agent where auth_user_id = (select auth.uid());
$$;

-- L'utente loggato è il titolare della sua agenzia?
create or replace function public.sono_titolare()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.agent
    where auth_user_id = (select auth.uid()) and role = 'owner'
  );
$$;

-- Al primo accesso collega l'utente all'agente con la sua stessa email (già verificata dal
-- link). Se più agenti hanno la stessa email vince il titolare, poi il più vecchio.
-- Restituisce l'id dell'agente collegato, o null se l'email non è di nessun agente.
create or replace function public.collega_agente()
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  utente uuid := (select auth.uid());
  email_utente text := lower((select auth.jwt()) ->> 'email');
  trovato uuid;
begin
  if utente is null then
    return null;
  end if;

  select id into trovato from public.agent where auth_user_id = utente;
  if trovato is not null then
    return trovato;
  end if;

  if coalesce(email_utente, '') = '' then
    return null;
  end if;

  select id into trovato
  from public.agent
  where auth_user_id is null and lower(email) = email_utente
  order by (role = 'owner') desc, created_at
  limit 1
  for update;

  if trovato is not null then
    update public.agent set auth_user_id = utente where id = trovato;
  end if;
  return trovato;
end;
$$;

revoke execute on function public.mia_agenzia(), public.sono_titolare(), public.collega_agente()
  from public, anon;
grant execute on function public.mia_agenzia(), public.sono_titolare(), public.collega_agente()
  to authenticated;

-- Agenzia: si legge la propria.
create policy "agenzia: lettura" on public.agency
  for select to authenticated
  using (id = (select public.mia_agenzia()));

-- Agenti: tutti leggono i colleghi, solo il titolare aggiunge, modifica e toglie.
create policy "agenti: lettura" on public.agent
  for select to authenticated
  using (agency_id = (select public.mia_agenzia()));
create policy "agenti: aggiunta dal titolare" on public.agent
  for insert to authenticated
  with check (agency_id = (select public.mia_agenzia()) and (select public.sono_titolare()));
create policy "agenti: modifica dal titolare" on public.agent
  for update to authenticated
  using (agency_id = (select public.mia_agenzia()) and (select public.sono_titolare()))
  with check (agency_id = (select public.mia_agenzia()));
create policy "agenti: rimozione dal titolare" on public.agent
  for delete to authenticated
  using (
    agency_id = (select public.mia_agenzia())
    and (select public.sono_titolare())
    and auth_user_id is distinct from (select auth.uid())
  );

-- Il collegamento all'utente (auth_user_id) lo scrive solo collega_agente(), mai il pannello.
revoke insert, update on public.agent from authenticated;
grant insert (agency_id, name, email, phone, role, slug) on public.agent to authenticated;
grant update (name, email, phone, role, slug) on public.agent to authenticated;

-- Immobili, schede, stanze e foto: tutto dentro la propria agenzia.
do $$
declare
  t text;
begin
  foreach t in array array['property', 'fact_sheet', 'room', 'photo']
  loop
    execute format(
      'create policy "%1$s: lettura" on public.%1$I for select to authenticated
         using (agency_id = (select public.mia_agenzia()))', t);
    execute format(
      'create policy "%1$s: aggiunta" on public.%1$I for insert to authenticated
         with check (agency_id = (select public.mia_agenzia()))', t);
    execute format(
      'create policy "%1$s: modifica" on public.%1$I for update to authenticated
         using (agency_id = (select public.mia_agenzia()))
         with check (agency_id = (select public.mia_agenzia()))', t);
    execute format(
      'create policy "%1$s: eliminazione" on public.%1$I for delete to authenticated
         using (agency_id = (select public.mia_agenzia()))', t);
  end loop;
end;
$$;

-- Contatti: l'agenzia li legge e ne cambia lo stato; li crea solo la pagina pubblica.
create policy "contatti: lettura" on public.lead
  for select to authenticated
  using (agency_id = (select public.mia_agenzia()));
create policy "contatti: modifica" on public.lead
  for update to authenticated
  using (agency_id = (select public.mia_agenzia()))
  with check (agency_id = (select public.mia_agenzia()));
revoke insert, update, delete on public.lead from authenticated;
grant update (status) on public.lead to authenticated;

-- Se un dato della scheda cambia dopo la verifica, la verifica decade e va confermata di
-- nuovo. Vale anche per le note: la guida le usa come i campi fissi.
create or replace function public.scheda_da_riverificare()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.verified_at is not distinct from old.verified_at
     and (new.price_amount, new.price_currency, new.monthly_fees_amount,
          new.monthly_fees_currency, new.surface_m2, new.rooms_count, new.floor,
          new.has_elevator, new.energy_class, new.year_built, new.heating,
          new.availability, new.notes)
       is distinct from
         (old.price_amount, old.price_currency, old.monthly_fees_amount,
          old.monthly_fees_currency, old.surface_m2, old.rooms_count, old.floor,
          old.has_elevator, old.energy_class, old.year_built, old.heating,
          old.availability, old.notes)
  then
    new.verified_at := null;
    new.verified_by := null;
  end if;
  return new;
end;
$$;

create trigger scheda_da_riverificare before update on public.fact_sheet
  for each row execute function public.scheda_da_riverificare();

-- Foto: file nel bucket privato "foto", in una cartella per agenzia: {agency_id}/{property_id}/...
update storage.buckets
set file_size_limit = 10 * 1024 * 1024,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'foto';

create policy "foto: lettura agenzia" on storage.objects
  for select to authenticated
  using (bucket_id = 'foto' and (storage.foldername(name))[1] = (select public.mia_agenzia())::text);
create policy "foto: caricamento agenzia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'foto' and (storage.foldername(name))[1] = (select public.mia_agenzia())::text);
create policy "foto: eliminazione agenzia" on storage.objects
  for delete to authenticated
  using (bucket_id = 'foto' and (storage.foldername(name))[1] = (select public.mia_agenzia())::text);
