-- Casa demo: testi in spagnolo e inglese accanto all'italiano. Si può rieseguire.
-- Va eseguito dopo seed.sql (in locale lo fa `supabase db reset`); sul database online
-- si incolla nel SQL editor.
--
-- Cambiare i testi farebbe scattare i trigger che tolgono la verifica della scheda e
-- l'approvazione della presentazione: qui le traduzioni non cambiano i dati italiani,
-- quindi verifica e approvazione si rimettono com'erano, nella stessa transazione.

do $$
declare
  immobile constant uuid := '00000000-0000-4000-8000-000000000003';
  verificata timestamptz;
  verificata_da text;
  approvata timestamptz;
begin
  select verified_at, verified_by into verificata, verificata_da
  from public.fact_sheet where property_id = immobile;
  select overview_approved_at into approvata from public.property where id = immobile;

  update public.fact_sheet set
    floor = floor || '{"es": "Baja", "en": "Ground"}',
    heating = heating || '{"es": "Individual por suelo radiante, bomba de calor", "en": "Independent underfloor heating, heat pump"}',
    availability = availability || '{"es": "Inmediata", "en": "Immediately"}',
    notes = notes || '{
      "es": [
        "Los gastos mensuales incluyen la limpieza de las zonas comunes y el mantenimiento del jardín comunitario. Los suministros van aparte.",
        "La cocina se queda amueblada, con los electrodomésticos. Los muebles del salón y de los dormitorios no se quedan.",
        "Plaza de garaje cubierta incluida en el precio, en el patio interior.",
        "Fibra óptica ya conectada."
      ],
      "en": [
        "The monthly fees cover cleaning of the shared areas and upkeep of the communal garden. Utilities are extra.",
        "The kitchen stays furnished, with its appliances. The living room and bedroom furniture does not stay.",
        "Covered parking space included in the price, in the inner courtyard.",
        "Fibre broadband already connected."
      ]
    }'
  where property_id = immobile;

  update public.room as r set name = r.name || t.name::jsonb, story = r.story || t.story::jsonb
  from (values
    ('00000000-0000-4000-8000-000000000101',
     '{"es": "Entrada", "en": "Entrance"}',
     '{"es": "Se entra en un recibidor amplio con un armario empotrado a medida. A la izquierda se va hacia la zona de día y a la derecha hacia los dormitorios.",
       "en": "You walk into a spacious entrance hall with a made-to-measure built-in wardrobe. To the left is the living area, to the right the bedrooms."}'),
    ('00000000-0000-4000-8000-000000000102',
     '{"es": "Salón", "en": "Living room"}',
     '{"es": "El salón es la estancia más luminosa de la casa: las ventanas dan al sur y la puerta acristalada se abre a la terraza. Mide unos 38 m².",
       "en": "The living room is the brightest room in the house: the windows face south and the glass door opens onto the terrace. It measures about 38 m²."}'),
    ('00000000-0000-4000-8000-000000000103',
     '{"es": "Cocina", "en": "Kitchen"}',
     '{"es": "Cocina con espacio para comer, separada del salón, con isla central y ventana al patio. Se queda amueblada, con horno, placa de inducción, frigorífico y lavavajillas.",
       "en": "Eat-in kitchen separate from the living room, with a central island and a window onto the courtyard. It stays furnished, with oven, induction hob, fridge and dishwasher."}'),
    ('00000000-0000-4000-8000-000000000104',
     '{"es": "Terraza", "en": "Terrace"}',
     '{"es": "La terraza, de unos 25 m², está cubierta en parte por una pérgola. Da al jardín comunitario.",
       "en": "The terrace of about 25 m² is half covered by a pergola. It looks out over the communal garden."}'),
    ('00000000-0000-4000-8000-000000000105',
     '{"es": "Dormitorio principal", "en": "Main bedroom"}',
     '{"es": "Dormitorio doble con baño privado y vestidor. La ventana da al este.",
       "en": "Double bedroom with en-suite bathroom and walk-in wardrobe. The window faces east."}'),
    ('00000000-0000-4000-8000-000000000106',
     '{"es": "Baño", "en": "Bathroom"}',
     '{"es": "El segundo baño tiene ducha a ras de suelo y ventana. Se reformó en 2021.",
       "en": "The second bathroom has a walk-in level shower and a window. It was renovated in 2021."}')
  ) as t(id, name, story)
  where r.id = t.id::uuid;

  update public.photo as f set caption = f.caption || t.caption::jsonb
  from (values
    ('00000000-0000-4000-8000-000000000201', '{"es": "La terraza con la pérgola y el jardín comunitario", "en": "The terrace with the pergola and the communal garden"}'),
    ('00000000-0000-4000-8000-000000000202', '{"es": "La entrada con el armario empotrado", "en": "The entrance with the built-in wardrobe"}'),
    ('00000000-0000-4000-8000-000000000203', '{"es": "La cocina con la isla central", "en": "The kitchen with the central island"}'),
    ('00000000-0000-4000-8000-000000000204', '{"es": "El salón con la puerta acristalada a la terraza", "en": "The living room with the glass door onto the terrace"}'),
    ('00000000-0000-4000-8000-000000000205', '{"es": "El dormitorio principal con el vestidor y el baño privado", "en": "The main bedroom with the walk-in wardrobe and en-suite bathroom"}'),
    ('00000000-0000-4000-8000-000000000206', '{"es": "La terraza con la pérgola, vista desde el salón", "en": "The terrace with the pergola, seen from the living room"}'),
    ('00000000-0000-4000-8000-000000000207', '{"es": "El baño reformado con la ducha a ras de suelo", "en": "The renovated bathroom with the level shower"}')
  ) as t(id, caption)
  where f.id = t.id::uuid;

  update public.property set
    title = title || '{"es": "Casa de demostración", "en": "Demo house"}',
    suggested_questions = suggested_questions || '{
      "es": ["¿Cuánto se paga al mes además de la hipoteca?", "¿Se quedan los muebles?", "¿Hay aire acondicionado?"],
      "en": ["What are the monthly costs on top of the mortgage?", "Does the furniture stay?", "Is there air conditioning?"]
    }',
    overview = overview || jsonb_build_object(
      'es',
      'Casa de 148 m² y 5 estancias en planta baja, construida en 2004, con calefacción individual por suelo radiante con bomba de calor y clase energética C. El salón, de unos 38 m², es la estancia más luminosa: las ventanas dan al sur y una puerta acristalada se abre a la terraza de unos 25 m², cubierta en parte por una pérgola y con vistas al jardín comunitario.' || chr(10) || chr(10) ||
      'La cocina, con espacio para comer, está separada, tiene isla central y se queda amueblada con los electrodomésticos. El dormitorio principal tiene baño privado y vestidor; el segundo baño, con ducha a ras de suelo, se reformó en 2021. El precio incluye una plaza de garaje cubierta, la fibra óptica ya está conectada y la casa está disponible de inmediato.',
      'en',
      'A 148 m², 5-room house on the ground floor, built in 2004, with independent underfloor heating from a heat pump and energy class C. The living room of about 38 m² is the brightest room: the windows face south and a glass door opens onto the terrace of about 25 m², half covered by a pergola and looking out over the communal garden.' || chr(10) || chr(10) ||
      'The eat-in kitchen is separate, with a central island, and stays furnished with its appliances. The main bedroom has an en-suite bathroom and a walk-in wardrobe; the second bathroom, with a level walk-in shower, was renovated in 2021. A covered parking space is included in the price, fibre broadband is already connected and the house is available immediately.'
    )
  where id = immobile;

  -- Verifica e approvazione come prima: i dati italiani non sono cambiati.
  update public.fact_sheet set verified_at = verificata, verified_by = verificata_da
  where property_id = immobile;
  update public.property set overview_approved_at = approvata where id = immobile;
end $$;
