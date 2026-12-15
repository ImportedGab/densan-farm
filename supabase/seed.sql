-- ============================================================================
-- Densan Farm — Initial Sample Data Seed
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
  google_maps_url
)
VALUES (
  1,
  '09622447671',
  '09622447671',
  'https://www.facebook.com/profile.php?id=61593779994123',
  'densanlivestockfarm@yahoo.com',
  'Monday – Sunday, 7:00 AM – 5:00 PM',
  'Town Proper & nearby barangays (chilled meat delivery via insulated cooler)',
  'https://maps.app.goo.gl/D7pVZM43iPLyjH8y5'
)
ON CONFLICT (id) DO NOTHING;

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
    'Brahman Cross Heifer',
    'Pasture-raised with calm temperament. Raised on rotational grazing with clean water and documented health care.',
    62000.00,
    true,
    'head',
    1,
    1,
    'available',
    true,
    '{"breed": "Brahman Cross", "age": "14 mos", "weight_kg": 280, "vaccines": "Hemosep & Dewormed (Up to date)"}'::jsonb,
    '{}'::text[]
  ),
  (
    'DF-C02',
    'livestock',
    'Cattle',
    'Native Pasture Steer',
    'Healthy grass-finished steer ready for farm inspection. Contact us directly for current live-weight pricing.',
    NULL,
    false,
    'head',
    1,
    1,
    'available',
    true,
    '{"breed": "Philippine Native Cross", "age": "18 mos", "weight_kg": 310, "vaccines": "Dewormed & FMD Vaccinated"}'::jsonb,
    '{}'::text[]
  ),
  (
    'DF-H01',
    'livestock',
    'Hogs',
    'Large White Grower Batch',
    'Healthy 4-month grower hogs raised in clean, well-ventilated pens.',
    14500.00,
    true,
    'batch',
    4,
    2,
    'available',
    true,
    '{"breed": "Large White", "age": "4 mos", "weight_kg": 65, "vaccines": "Hog Cholera & Dewormed"}'::jsonb,
    '{}'::text[]
  ),
  (
    'DF-G01',
    'livestock',
    'Goats',
    'Boer Cross Buck',
    'Sturdy breeding buck with good conformation and clean forage diet.',
    11000.00,
    true,
    'head',
    1,
    1,
    'reserved',
    true,
    '{"breed": "Boer Cross", "age": "11 mos", "weight_kg": 42, "vaccines": "Dewormed"}'::jsonb,
    '{}'::text[]
  ),
  (
    'DF-M01',
    'meat',
    'Beef',
    'Grass-Fed Beef Ribeye',
    'Hand-trimmed 1-inch steaks, individually vacuum-sealed and kept chilled at 0–4°C.',
    540.00,
    true,
    'kg',
    3,
    5,
    'low_stock',
    true,
    '{"cut_type": "Ribeye Steak", "packaging": "1 kg vacuum-sealed", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    '{}'::text[]
  ),
  (
    'DF-M02',
    'meat',
    'Pork',
    'Fresh Pork Belly (Liempo)',
    'Cleanly trimmed pork belly slabs, portioned in 1 kg vacuum packs for grilling or roasting.',
    360.00,
    true,
    'kg',
    18,
    5,
    'available',
    true,
    '{"cut_type": "Pork Belly", "packaging": "1 kg vacuum-sealed", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    '{}'::text[]
  ),
  (
    'DF-M03',
    'meat',
    'Goat',
    'Caldereta Goat Cuts',
    'Bone-in cubed goat cuts packed fresh and ready for stewing.',
    480.00,
    true,
    'kg',
    6,
    4,
    'available',
    true,
    '{"cut_type": "Mixed Stew Cuts", "packaging": "1 kg vacuum-sealed", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    '{}'::text[]
  ),
  (
    'DF-M04',
    'meat',
    'Poultry',
    'Free-Range Dressed Chicken',
    'Whole dressed native-cross chicken (~1.3 kg per pack), cleanly dressed and sealed.',
    280.00,
    true,
    'pack',
    0,
    5,
    'sold_out',
    true,
    '{"cut_type": "Whole Dressed", "packaging": "1.3 kg pack", "cold_chain": "Chilled 0–4°C"}'::jsonb,
    '{}'::text[]
  )
ON CONFLICT (sku) DO NOTHING;
