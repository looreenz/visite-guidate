-- Link per chi presenta l'immobile: /i/{immobile}?da={agente}.
-- Lo slug dell'agente sceglie, dentro la stessa agenzia, il nome mostrato al visitatore
-- e chi riceve i contatti. Senza ?da= vale l'agente dell'immobile, come prima.
alter table public.agent
  add column slug text check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

alter table public.agent
  add constraint agent_slug_unico_per_agenzia unique (agency_id, slug);

-- Il contatto ricorda a quale agente è stato assegnato (quello del link, o dell'immobile).
alter table public.lead
  add column agent_id uuid,
  add constraint lead_agent_stessa_agenzia
    foreign key (agent_id, agency_id) references public.agent (id, agency_id)
    on delete set null (agent_id);
create index lead_agent_id_idx on public.lead (agent_id);
