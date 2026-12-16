-- ============================================================================
-- Densan Farm — Initial Sample Data Seed (16 Philippine Livestock & Meat Items)
-- ============================================================================
-- Safe to run after supabase/schema.sql. Uses ON CONFLICT DO NOTHING.
-- ============================================================================

INSERT INTO public.farm_settings (
  id,
  phone,
  viber,
  messenger_url,
  email,
  pickup_hours,
  delivery_areas,
  google_maps_url,
  reservation_expiry_hours
)
VALUES (
  1,
  '09622447671',
  '09622447671',
  'https://www.facebook.com/profile.php?id=61593779994123',
  'densanlivestockfarm@yahoo.com',
  'Monday – Sunday, 7:00 AM – 5:00 PM',
  'Town Proper & nearby barangays (chilled meat delivery via insulated cooler)',
  'https://maps.app.goo.gl/D7pVZM43iPLyjH8y5',
  48
)
ON CONFLICT (id) DO UPDATE SET
  reservation_expiry_hours = EXCLUDED.reservation_expiry_hours;

INSERT INTO public.products (
  sku,
  listing_type,
  category,
  name,
  description,
  price,
  show_price,
  unit,
  stock_qty,
  low_stock_threshold,
  status,
  is_published,
  details,
  images
)
VALUES
  (
    'DF-C01',
    'livestock',
    'Cattle',
    'Brahman Cross Heifer (Baka)',
    'Pasture-raised Brahman cross with calm temperament, adapted to Philippine tropical heat. Rotational grazing with documented health care.',
    62000.00,
    true,
    'head',
    1,
    1,
    'available',
    true,
    '{"breed": "Brahman Cross", "age": "14 mos", "weight_kg": 280, "vaccines": "Hemosep & Dewormed (Up to date)"}'::jsonb,
    ARRAY[
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Bull_grazing_Progardes_Desmanthus_-Townsville_7997.JPG/960px-Bull_grazing_Progardes_Desmanthus_-Townsville_7997.JPG',
      'https://images.unsplash.com/photo-1791179953678-d4d661658dd7?auto=format&fit=crop&w=900&q=80'
    ]
  ),
  (
    'DF-C02',
    'livestock',
    'Cattle',
    'Philippine Native Pasture Steer',
    'Healthy grass-finished native cattle ready for farm gate inspection. Contact us directly for current live-weight pricing.',
    NULL,
    false,
    'head',
    1,
    1,
    'available',
    true,
    '{"breed": "Philippine Native Cross", "age": "18 mos", "weight_kg": 310, "vaccines": "Dewormed & FMD Vaccinated"}'::jsonb,
    ARRAY[
      'https://images.unsplash.com/photo-1791179953678-d4d661658dd7?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1769056644224-2e235d695354?auto=format&fit=crop&w=900&q=80'
    ]
  ),
  (
    'DF-H01',
    'livestock',
    'Hogs',
    'Large White / Landrace Grower',
    'Fast-growing 4-month fattener hogs raised in clean, well-ventilated pens with balanced commercial feeds.',
    14500.00,
    true,
    'head',
    4,
    2,
    'available',
    true,
    '{"breed": "Large White × Landrace", "age": "4 mos", "weight_kg": 68, "vaccines": "Hog Cholera & Dewormed"}'::jsonb,
    ARRAY['https://images.unsplash.com/photo-1681153573656-dde97fa28d71?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-H02',
    'livestock',
    'Hogs',
    'Native Lechon Piglet (Biik)',
    'Ideal size for family fiesta lechon or backyard raising. Active, healthy, and weaned cleanly.',
    4200.00,
    true,
    'head',
    6,
    2,
    'available',
    true,
    '{"breed": "Philippine Native Pig", "age": "2.5 mos", "weight_kg": 18, "vaccines": "Iron & Dewormed"}'::jsonb,
    ARRAY['https://images.unsplash.com/photo-1548781518-d5f5e6a5e281?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-G01',
    'livestock',
    'Goats',
    'Boer × Anglo-Nubian Buck',
    'Upgraded meat-type breeding buck with strong frame and clean forage-plus-concentrate diet.',
    12500.00,
    true,
    'head',
    1,
    1,
    'reserved',
    true,
    jsonb_build_object(
      'breed', 'Boer × Anglo-Nubian',
      'age', '11 mos',
      'age_value', 11,
      'age_unit', 'months',
      'age_recorded_at', now(),
      'reserved_at', now(),
      'weight_kg', 44,
      'vaccines', 'Dewormed & Vitamin ADE'
    ),
    ARRAY[
      'https://images.unsplash.com/photo-1789568682051-88ca5ba673a3?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1788328248955-e7362f7c8bf9?auto=format&fit=crop&w=900&q=80'
    ]
  ),
  (
    'DF-G02',
    'livestock',
    'Goats',
    'Native Goat Doe (Kambing)',
    'Hardy pasture-fed native doe suited for backyard grazing or upgrading with Boer bucks.',
    7500.00,
    true,
    'head',
    3,
    1,
    'available',
    true,
    '{"breed": "Philippine Native Goat", "age": "9 mos", "weight_kg": 26, "vaccines": "Dewormed"}'::jsonb,
    ARRAY['https://images.unsplash.com/photo-1753772662908-3a9f54574be1?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-P01',
    'livestock',
    'Poultry',
    'Free-Range Native Chicken (Bisaya)',
    'Flavorful pasture-foraged Philippine native chickens ideal for tinola, inasal, or backyard breeding.',
    380.00,
    true,
    'head',
    20,
    5,
    'available',
    true,
    '{"breed": "Native Bisaya / Darag", "age": "5 mos", "weight_kg": 1.5, "vaccines": "NCD B1B1 Vaccinated"}'::jsonb,
    ARRAY['https://images.unsplash.com/photo-1790705867758-1199e56cd180?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-P02',
    'livestock',
    'Poultry',
    'Ready-to-Lay Pullets (Lohmann)',
    '16-week vaccinated brown egg layer pullets ready to start laying in 2–3 weeks.',
    320.00,
    true,
    'head',
    30,
    10,
    'available',
    true,
    '{"breed": "Lohmann Brown", "age": "16 wks", "weight_kg": 1.4, "vaccines": "Complete Layer Program"}'::jsonb,
    ARRAY['https://images.unsplash.com/photo-1733044102247-61d29265803a?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-M01',
    'meat',
    'Beef',
    'Grass-Fed Beef Ribeye',
    'Hand-trimmed 1-inch ribeye steaks, individually vacuum-sealed and kept chilled at 0–4°C.',
    560.00,
    true,
    'kg',
    3,
    5,
    'low_stock',
    true,
    '{"cut_type": "Ribeye Steak", "packaging": "1 kg vacuum-sealed", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    ARRAY[
      'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=900&q=80',
      'https://plus.unsplash.com/premium_photo-1726863084475-e9169bb95b7a?auto=format&fit=crop&w=900&q=80'
    ]
  ),
  (
    'DF-M02',
    'meat',
    'Beef',
    'Beef Bulalo (Bone-In Shank)',
    'Marrow-rich beef shank sliced cleanly for traditional Batangas-style bulalo and nilagang baka.',
    440.00,
    true,
    'kg',
    12,
    5,
    'available',
    true,
    '{"cut_type": "Bone-In Shank", "packaging": "1 kg vacuum-sealed", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    ARRAY['https://plus.unsplash.com/premium_photo-1669986145776-22292fc25252?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-M03',
    'meat',
    'Pork',
    'Fresh Pork Belly (Liempo)',
    'Cleanly trimmed pork belly slabs ideal for inihaw na liempo, lechon kawali, or sinigang.',
    370.00,
    true,
    'kg',
    18,
    5,
    'available',
    true,
    '{"cut_type": "Pork Belly", "packaging": "1 kg vacuum-sealed", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    ARRAY['https://plus.unsplash.com/premium_photo-1663040364167-b8026d3307dc?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-M04',
    'meat',
    'Pork',
    'Pork Kasim (Shoulder Cut)',
    'Tender lean-to-fat pork shoulder cut fresh daily for adobo, menudo, or pork BBQ skewers.',
    340.00,
    true,
    'kg',
    14,
    5,
    'available',
    true,
    '{"cut_type": "Pork Shoulder", "packaging": "1 kg vacuum-sealed", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    ARRAY['https://images.unsplash.com/photo-1720264714469-4ba66d42d6af?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-M05',
    'meat',
    'Pork',
    'Pork Pata (Front Hock)',
    'Whole or chopped front pork hock ready for crispy pata, pata tim, or kare-kare.',
    295.00,
    true,
    'kg',
    4,
    5,
    'low_stock',
    true,
    '{"cut_type": "Front Pork Hock", "packaging": "1.5 kg pack", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    ARRAY['https://images.unsplash.com/photo-1606851685679-2a35cfdd62d6?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-M06',
    'meat',
    'Goat',
    'Caldereta Goat Cuts (Kambing)',
    'Cleanly dressed bone-in cubed goat cuts packed fresh for kaldereta, papaitan, or kilawin.',
    490.00,
    true,
    'kg',
    6,
    4,
    'available',
    true,
    '{"cut_type": "Mixed Stew Cuts", "packaging": "1 kg vacuum-sealed", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    ARRAY['https://plus.unsplash.com/premium_photo-1726863084475-e9169bb95b7a?auto=format&fit=crop&w=900&q=80']
  ),
  (
    'DF-M07',
    'meat',
    'Poultry',
    'Free-Range Dressed Chicken',
    'Whole dressed native-cross chicken (~1.3 kg per pack), cleanly dressed, chilled, and sealed.',
    285.00,
    true,
    'pack',
    0,
    5,
    'sold_out',
    true,
    '{"cut_type": "Whole Dressed", "packaging": "1.3 kg pack", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    ARRAY[
      'https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1606851577347-5ec511dfb22d?auto=format&fit=crop&w=900&q=80'
    ]
  ),
  (
    'DF-M08',
    'meat',
    'Poultry',
    'Farm Fresh Brown Eggs (30 pcs)',
    'Daily-harvested medium-to-large brown eggs from our free-range & layer hens, packed 30 per tray.',
    250.00,
    true,
    'tray',
    15,
    5,
    'available',
    true,
    '{"cut_type": "Medium–Large Brown", "packaging": "30 pcs pulp tray", "cold_chain": "Fresh Daily Harvest"}'::jsonb,
    ARRAY['https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f7/Trays_of_eggs.jpg/960px-Trays_of_eggs.jpg']
  )
ON CONFLICT (sku) DO NOTHING;
