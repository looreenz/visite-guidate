-- Domande a cui la guida non sapeva rispondere. La guida le registra (strumento
-- segnala_domanda); l'agenzia le vede nel pannello e risponde una volta: da lì in poi la
-- guida usa la risposta. La stessa domanda (a meno di maiuscole e punteggiatura) somma le volte.
create table public.question (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null,
  agency_id uuid not null,
  text text not null check (length(trim(text)) between 1 and 300),
  -- Testo normalizzato per riconoscere la stessa domanda.
  text_key text not null,
  times_asked integer not null default 1 check (times_asked > 0),
  last_asked_at timestamptz not null default now(),
  status text not null default 'aperta' check (status in ('aperta', 'risposta', 'ignorata')),
  answer text check (length(answer) <= 1000),
  answered_by text,
  answered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (property_id, agency_id) references public.property (id, agency_id) on delete cascade,
  constraint question_risposta_completa check (
    (status = 'risposta') = (answer is not null and length(trim(answer)) > 0 and answered_at is not null)
  ),
  unique (property_id, text_key)
);
create index question_agency_id_idx on public.question (agency_id);

create trigger imposta_updated_at before update on public.question
  for each row execute function public.imposta_updated_at();

alter table public.question enable row level security;

-- L'agenzia legge le sue domande e scrive risposta e stato; le crea solo la guida (server).
create policy "domande: lettura" on public.question
  for select to authenticated
  using (agency_id = (select public.mia_agenzia()));
create policy "domande: modifica" on public.question
  for update to authenticated
  using (agency_id = (select public.mia_agenzia()))
  with check (agency_id = (select public.mia_agenzia()));
revoke all on public.question from anon;
revoke insert, update, delete on public.question from authenticated;
grant update (status, answer, answered_by, answered_at) on public.question to authenticated;

-- Registra una domanda (o ne somma una volta se c'è già). Solo il server, con la chiave segreta.
-- Una domanda ignorata resta ignorata; una già risposta non torna aperta.
create or replace function public.registra_domanda(p_property_id uuid, p_text text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_text text := left(trim(regexp_replace(p_text, '\s+', ' ', 'g')), 300);
  v_key text := trim(regexp_replace(lower(v_text), '[^[:alnum:]]+', ' ', 'g'));
begin
  if v_key = '' then
    return;
  end if;
  insert into public.question (property_id, agency_id, text, text_key)
  select p.id, p.agency_id, v_text, v_key
  from public.property p
  where p.id = p_property_id
  on conflict (property_id, text_key) do update
    set times_asked = public.question.times_asked + 1,
        last_asked_at = now();
end;
$$;

revoke execute on function public.registra_domanda(uuid, text) from public, anon, authenticated;
grant execute on function public.registra_domanda(uuid, text) to service_role;
