-- Richiesta di visita: il compratore propone giorno e ora insieme ai suoi dati, l'agente
-- conferma, sposta o annulla dal pannello. Nessun calendario collegato: l'agente scarica un
-- file .ics. Le due colonne vanno sempre insieme.
alter table public.lead
  add column visit_at timestamptz,
  add column visit_status text check (visit_status in ('da_confermare', 'confermata', 'annullata')),
  add constraint lead_visita_completa check ((visit_at is null) = (visit_status is null));
create index lead_visite_idx on public.lead (agency_id, visit_at) where visit_at is not null;

grant update (visit_at, visit_status) on public.lead to authenticated;

-- Numero WhatsApp dell'agente, mostrato ai compratori sulla pagina dell'immobile. È separato
-- da agent.phone, che resta interno: compare in pubblico solo se l'agenzia lo scrive qui.
alter table public.agent
  add column whatsapp text check (whatsapp ~ '^\+[1-9][0-9]{6,14}$');

grant insert (whatsapp), update (whatsapp) on public.agent to authenticated;
