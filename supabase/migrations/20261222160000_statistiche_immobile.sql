-- Numeri per il report al proprietario: quante volte al giorno si apre la guida di un immobile
-- e su quali argomenti arrivano le domande. Solo conteggi: niente testo delle domande, niente
-- visitatori, niente orari. Chi ha aperto o chiesto non si può ricostruire da qui.
create table public.property_stat (
  property_id uuid not null,
  agency_id uuid not null,
  day date not null,
  -- 'apertura', oppure l'argomento di una domanda (src/lib/argomenti.ts).
  kind text not null check (kind in (
    'apertura', 'prezzo', 'spese', 'spazi', 'arredi', 'impianti', 'esterni',
    'zona', 'stato', 'tempi', 'visita', 'altro'
  )),
  total integer not null default 1 check (total > 0),
  primary key (property_id, day, kind),
  foreign key (property_id, agency_id) references public.property (id, agency_id) on delete cascade
);
create index property_stat_agency_id_idx on public.property_stat (agency_id);

alter table public.property_stat enable row level security;

-- L'agenzia legge i suoi numeri; li scrive solo il server.
create policy "statistiche: lettura" on public.property_stat
  for select to authenticated
  using (agency_id = (select public.mia_agenzia()));
revoke all on public.property_stat from anon;
revoke insert, update, delete, truncate on public.property_stat from authenticated;

-- Aggiunge uno al conteggio di oggi. Solo il server, con la chiave segreta.
create or replace function public.conta_statistica(p_property_id uuid, p_kind text)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.property_stat (property_id, agency_id, day, kind)
  select p.id, p.agency_id, (now() at time zone 'Europe/Zurich')::date, p_kind
  from public.property p
  where p.id = p_property_id
  on conflict (property_id, day, kind) do update
    set total = public.property_stat.total + 1;
$$;
revoke execute on function public.conta_statistica(uuid, text) from public, anon, authenticated;
grant execute on function public.conta_statistica(uuid, text) to service_role;

-- I totali da un giorno in poi, più il primo giorno contato in assoluto (first_day), per dire
-- nel report da quando esistono i numeri. Passa dalle policy: ognuno vede la sua agenzia.
create or replace function public.statistiche_immobile(p_property_id uuid, p_from date)
returns table (kind text, total bigint, first_day date)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.kind, coalesce(sum(s.total) filter (where s.day >= p_from), 0)::bigint, min(s.day)
  from public.property_stat s
  where s.property_id = p_property_id
  group by s.kind;
$$;
revoke execute on function public.statistiche_immobile(uuid, date) from public, anon;
grant execute on function public.statistiche_immobile(uuid, date) to authenticated;
