-- Casa demo: immobile inventato, usato come dati di prova. Non va mai pubblicato come annuncio vero.
-- Gli id sono fissi così il file si può rieseguire senza creare doppioni.
-- Agenzia "Altalume Immobiliare": nome inventato per le demo (controllato sul web: nessuna agenzia vera lo usa). Logo in public/agenzie/.
-- Dopo averlo eseguito, mettere la propria email nella colonna email della tabella agent
-- (riga "Marco"): è lì che arrivano i contatti lasciati sulla pagina.

insert into public.agency (id, slug, name, logo_path, color, guide_name)
values ('00000000-0000-4000-8000-000000000001', 'altalume', 'Altalume Immobiliare', '/agenzie/altalume.svg', '#0F5F5C', 'Lia')
on conflict (id) do nothing;

insert into public.agent (id, agency_id, slug, name, email, role)
values ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'marco', 'Marco', null, 'owner')
on conflict (id) do nothing;

-- Secondo agente, per provare il link /i/casa-demo?da=giulia.
insert into public.agent (id, agency_id, slug, name, email, role)
values ('00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'giulia', 'Giulia', null, 'agent')
on conflict (id) do nothing;

insert into public.property (id, agency_id, agent_id, slug, title, locality, status, is_demo, suggested_questions, overview, overview_approved_at)
values (
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  'casa-demo',
  '{"it": "Casa demo"}',
  'Altea',
  'online',
  true,
  '{"it": ["Quanto si paga al mese oltre al mutuo?", "I mobili restano?", "C''è l''aria condizionata?"]}',
  -- Presentazione: il primo messaggio della guida, scritto solo dai dati qui sotto.
  jsonb_build_object('it',
    'Casa di 148 m² e 5 locali al piano terra, costruita nel 2004, con riscaldamento autonomo a pavimento a pompa di calore e classe energetica C. Il soggiorno di circa 38 m² è la stanza più luminosa: le finestre guardano a sud e una porta a vetri si apre sulla terrazza di circa 25 m², coperta per metà da una pergola e affacciata sul giardino condominiale.' || chr(10) || chr(10) ||
    'La cucina abitabile è separata, con isola centrale, e resta arredata con gli elettrodomestici. La camera principale ha bagno privato e cabina armadio; il secondo bagno, con doccia a filo pavimento, è stato rifatto nel 2021. Nel prezzo è incluso un posto auto coperto, la fibra ottica è già collegata e la casa è disponibile subito.'),
  '2026-12-17'
)
on conflict (id) do nothing;

insert into public.fact_sheet (
  property_id, agency_id,
  price_amount, price_currency, monthly_fees_amount, monthly_fees_currency,
  surface_m2, rooms_count, floor, has_elevator, energy_class, year_built,
  heating, availability, notes, verified_by, verified_at
)
values (
  '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
  485000, 'EUR', 120, 'EUR',
  148, 5, '{"it": "Terra"}', false, 'C', 2004,
  '{"it": "Autonomo a pavimento, pompa di calore"}',
  '{"it": "Subito"}',
  '{"it": [
    "Le spese mensili comprendono pulizia delle parti comuni e manutenzione del giardino condominiale. Le utenze sono a parte.",
    "La cucina resta arredata, con gli elettrodomestici. I mobili del soggiorno e delle camere non restano.",
    "Posto auto coperto incluso nel prezzo, nel cortile interno.",
    "Fibra ottica già collegata."
  ]}',
  'Marco', '2026-11-28'
)
on conflict (property_id) do nothing;

insert into public.room (id, property_id, agency_id, slug, position, name, story, approved_at)
values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   'ingresso', 1, '{"it": "Ingresso"}',
   '{"it": "Si entra in un ingresso ampio con un armadio a muro su misura. A sinistra si va verso la zona giorno, a destra verso le camere."}',
   '2026-11-28'),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   'soggiorno', 2, '{"it": "Soggiorno"}',
   '{"it": "Il soggiorno è la stanza più luminosa della casa: le finestre guardano a sud e la porta a vetri si apre sulla terrazza. Misura circa 38 m²."}',
   '2026-11-28'),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   'cucina', 3, '{"it": "Cucina"}',
   '{"it": "Cucina abitabile separata dal soggiorno, con isola centrale e finestra sul cortile. Resta arredata, con forno, piano a induzione, frigorifero e lavastoviglie."}',
   '2026-11-28'),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   'terrazza', 4, '{"it": "Terrazza"}',
   '{"it": "La terrazza di circa 25 m² è coperta per metà da una pergola. Si affaccia sul giardino condominiale."}',
   '2026-11-28'),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   'camera-principale', 5, '{"it": "Camera principale"}',
   '{"it": "Camera matrimoniale con bagno privato e cabina armadio. La finestra guarda a est."}',
   '2026-11-28'),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   'bagno', 6, '{"it": "Bagno"}',
   '{"it": "Il secondo bagno ha doccia a filo pavimento e finestra. È stato rifatto nel 2021."}',
   '2026-11-28')
on conflict (id) do nothing;

-- Le foto della casa demo sono generate con l'AI e stanno nell'app (public/), non nel bucket.
insert into public.photo (id, property_id, agency_id, room_id, storage_path, caption, position, is_cover)
values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   null, '/immobili/casa-demo/esterno.jpg',
   '{"it": "La terrazza con la pergola e il giardino condominiale"}', 0, true),
  ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000101', '/immobili/casa-demo/ingresso.jpg',
   '{"it": "L''ingresso con l''armadio a muro"}', 1, false),
  ('00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000103', '/immobili/casa-demo/cucina.jpg',
   '{"it": "La cucina con l''isola centrale"}', 3, false),
  ('00000000-0000-4000-8000-000000000204', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000102', '/immobili/casa-demo/soggiorno.jpg',
   '{"it": "Il soggiorno con la porta a vetri sulla terrazza"}', 2, false),
  ('00000000-0000-4000-8000-000000000205', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000105', '/immobili/casa-demo/camera-principale.jpg',
   '{"it": "La camera principale con la cabina armadio e il bagno privato"}', 5, false),
  ('00000000-0000-4000-8000-000000000206', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000104', '/immobili/casa-demo/terrazza.jpg',
   '{"it": "La terrazza con la pergola, vista dal soggiorno"}', 4, false),
  ('00000000-0000-4000-8000-000000000207', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000106', '/immobili/casa-demo/bagno.jpg',
   '{"it": "Il bagno rifatto con la doccia a filo pavimento"}', 6, false)
on conflict (id) do nothing;
