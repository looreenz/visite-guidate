-- Schema iniziale della fase A: agenzie, agenti, immobili, schede, stanze, foto e contatti.
-- Conversazioni, messaggi ed eventi arrivano nei passi successivi.
--
-- Convenzioni (dal Brief tecnico finale):
-- - ogni tabella ha id uuid, created_at e updated_at;
-- - ogni riga che appartiene a un'agenzia ha agency_id, legato all'immobile con una
--   chiave esterna composta, così non può puntare a un immobile di un'altra agenzia;
-- - i testi che vede il visitatore sono jsonb per lingua, per esempio {"it": "..."};
-- - gli importi sono importo + valuta (codice ISO a 3 lettere), non CHF fissi.
--
-- Accesso: RLS attiva ovunque e nessuna policy. Gli utenti anonimi e quelli loggati non
-- leggono niente direttamente; la pagina pubblica e il modulo di contatto passano dal
-- codice server con la chiave segreta. Le policy per le agenzie arrivano con il pannello.

create or replace function public.imposta_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Testo per lingua: un oggetto jsonb con almeno l'italiano.
create or replace function public.testo_valido(t jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(t) = 'object' and coalesce(length(trim(t ->> 'it')), 0) > 0;
$$;

create table public.agency (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  logo_path text,
  color text not null default '#0F5F5C' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  languages text[] not null default '{it}',
  guide_name text not null default 'Lia',
  alert_email text,
  alert_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.agent (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agency (id) on delete cascade,
  auth_user_id uuid unique references auth.users (id) on delete set null,
  name text not null,
  email text,
  phone text,
  role text not null default 'agent' check (role in ('owner', 'agent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, agency_id)
);
create index agent_agency_id_idx on public.agent (agency_id);

create table public.property (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agency (id) on delete cascade,
  agent_id uuid not null,
  slug text unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title jsonb not null check (public.testo_valido(title)),
  locality text not null,
  address text,
  status text not null default 'draft' check (status in ('draft', 'online', 'sold')),
  -- Immobile inventato, usato come dati di prova: la pagina lo dice chiaramente.
  is_demo boolean not null default false,
  -- Domande suggerite sotto la chat, per lingua: {"it": ["...", "..."]}.
  suggested_questions jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, agency_id),
  foreign key (agent_id, agency_id) references public.agent (id, agency_id),
  constraint property_online_ha_slug check (status <> 'online' or slug is not null)
);
create index property_agency_id_idx on public.property (agency_id);

-- Campi fissi verificati dall'agenzia: sono l'unica fonte di prezzo e dati chiave.
create table public.fact_sheet (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null unique,
  agency_id uuid not null,
  price_amount numeric(12, 2) not null check (price_amount >= 0),
  price_currency char(3) not null default 'EUR',
  monthly_fees_amount numeric(10, 2) check (monthly_fees_amount >= 0),
  monthly_fees_currency char(3) not null default 'EUR',
  surface_m2 numeric(7, 1) not null check (surface_m2 > 0),
  rooms_count smallint not null check (rooms_count > 0),
  floor jsonb not null check (public.testo_valido(floor)),
  has_elevator boolean not null,
  energy_class text not null,
  year_built smallint,
  heating jsonb not null check (public.testo_valido(heating)),
  availability jsonb not null check (public.testo_valido(availability)),
  -- Note dell'agenzia per lingua: {"it": ["...", "..."]}.
  notes jsonb not null default '{}',
  -- Finché verified_at è nullo, la pagina pubblica non mostra l'immobile.
  verified_by text,
  verified_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (property_id, agency_id) references public.property (id, agency_id) on delete cascade,
  constraint fact_sheet_verifica_completa check ((verified_at is null) = (verified_by is null))
);
create index fact_sheet_agency_id_idx on public.fact_sheet (agency_id);

create table public.room (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null,
  agency_id uuid not null,
  -- Parte dell'indirizzo della pagina stanza (/i/{immobile}/s/{stanza}) e del suo QR.
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  position smallint not null default 0,
  name jsonb not null check (public.testo_valido(name)),
  -- Racconto approvato, per lingua. La guida usa solo questo.
  story jsonb not null default '{}',
  -- Bozza scritta dall'AI, in attesa di approvazione. Non va mai al visitatore.
  ai_draft jsonb,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, slug),
  unique (id, agency_id),
  foreign key (property_id, agency_id) references public.property (id, agency_id) on delete cascade,
  constraint room_approvata_con_testo check (approved_at is null or public.testo_valido(story))
);
create index room_agency_id_idx on public.room (agency_id);

create table public.photo (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null,
  agency_id uuid not null,
  room_id uuid,
  -- Percorso nel bucket privato "foto". Un percorso che inizia con "/" è un file
  -- statico dell'app (solo per la casa demo, con foto generate dall'AI).
  storage_path text not null,
  caption jsonb not null default '{}',
  position smallint not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (property_id, agency_id) references public.property (id, agency_id) on delete cascade,
  foreign key (room_id, agency_id) references public.room (id, agency_id) on delete set null (room_id)
);
create index photo_property_id_idx on public.photo (property_id);
create index photo_room_id_idx on public.photo (room_id);
create unique index photo_una_copertina on public.photo (property_id) where is_cover;

-- Contatti lasciati dai visitatori. L'agenzia è in genere titolare di questi dati.
create table public.lead (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null,
  agency_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 120),
  phone text check (length(phone) <= 40),
  email text check (length(email) <= 254),
  message text check (length(message) <= 1000),
  -- Qualificazione leggera, tutta opzionale.
  budget text check (length(budget) <= 80),
  mortgage text check (mortgage in ('si', 'no', 'approvato')),
  timing text check (timing in ('subito', '3_mesi', '6_mesi_e_oltre')),
  -- Riassunto di 3 righe e punteggio scritti dall'AI (passo successivo).
  summary text,
  score smallint,
  language text not null default 'it',
  -- Consenso obbligatorio, con data e testo mostrato.
  consent_at timestamptz not null,
  consent_text text not null,
  status text not null default 'nuovo' check (status in ('nuovo', 'contattato', 'chiuso')),
  email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (property_id, agency_id) references public.property (id, agency_id) on delete cascade,
  constraint lead_telefono_o_email check (
    coalesce(length(trim(phone)), 0) > 0 or coalesce(length(trim(email)), 0) > 0
  )
);
create index lead_agency_id_idx on public.lead (agency_id, created_at desc);
create index lead_property_id_idx on public.lead (property_id);

-- updated_at aggiornato a ogni modifica.
do $$
declare
  t text;
begin
  foreach t in array array['agency', 'agent', 'property', 'fact_sheet', 'room', 'photo', 'lead']
  loop
    execute format(
      'create trigger imposta_updated_at before update on public.%I
         for each row execute function public.imposta_updated_at()',
      t
    );
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Bucket privato per le foto: si servono solo con URL firmati a scadenza.
insert into storage.buckets (id, name, public)
values ('foto', 'foto', false)
on conflict (id) do nothing;
