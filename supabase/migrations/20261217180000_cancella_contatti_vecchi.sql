-- I contatti (lead) si conservano al massimo 12 mesi, come dice l'informativa privacy e il
-- modulo: ogni notte alle 3 (UTC) si cancellano quelli più vecchi. Se cambia la durata,
-- cambiare anche CONSERVAZIONE_MESI in src/lib/contatto.ts.
create extension if not exists pg_cron;

select cron.schedule(
  'cancella-contatti-vecchi',
  '0 3 * * *',
  $$delete from public.lead where created_at < now() - interval '12 months'$$
);
