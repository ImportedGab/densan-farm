-- ============================================================================
-- Densan Farm — Supabase PostgreSQL Schema, RLS Policies, Triggers & RPC
-- ============================================================================
-- Run this file once in the Supabase SQL Editor (after creating your project).
-- Every table enables Row-Level Security (RLS) immediately upon creation.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

-- 1a. Staff / Owner Profiles (1:1 with auth.users)
-- Uses a roles text[] array so granular staff roles can be added later with zero schema rewrites.
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  roles text[] NOT NULL DEFAULT ARRAY['admin']::text[],
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_roles_valid CHECK (
    roles <@ ARRAY['admin', 'inventory', 'sales', 'marketing']::text[]
    AND cardinality(roles) >= 1
  )
);

-- 1b. Unified Products Table (Both Live Animals and Farm Meats / Butcher Cuts)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku text NOT NULL UNIQUE,
  listing_type text NOT NULL CHECK (listing_type IN ('livestock', 'meat')),
  category text NOT NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(12, 2) CHECK (price IS NULL OR price >= 0),
  show_price boolean NOT NULL DEFAULT true,
  unit text NOT NULL CHECK (length(btrim(unit)) > 0),
  stock_qty numeric(10, 2) NOT NULL DEFAULT 1 CHECK (stock_qty >= 0),
  low_stock_threshold numeric(10, 2) NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  status text NOT NULL DEFAULT 'available' CHECK (
    status IN ('available', 'reserved', 'low_stock', 'sold', 'sold_out')
  ),
  is_published boolean NOT NULL DEFAULT true,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  images text[] NOT NULL DEFAULT '{}'::text[],
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_catalog
  ON public.products (listing_type, is_published, status);
CREATE INDEX IF NOT EXISTS idx_products_category
  ON public.products (category);

-- 1c. Buyer Inquiries & Reservations
CREATE TABLE IF NOT EXISTS public.inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_snapshot text NOT NULL DEFAULT '' CHECK (char_length(product_snapshot) <= 160),
  inquiry_type text NOT NULL CHECK (inquiry_type IN ('livestock', 'meat', 'general')),
  buyer_name text NOT NULL CHECK (char_length(btrim(buyer_name)) BETWEEN 2 AND 120),
  contact_info text NOT NULL CHECK (char_length(btrim(contact_info)) BETWEEN 4 AND 80),
  requested_qty numeric(10, 2) CHECK (
    requested_qty IS NULL OR (requested_qty > 0 AND requested_qty <= 10000)
  ),
  fulfillment_method text NOT NULL CHECK (fulfillment_method IN ('pickup', 'delivery')),
  delivery_address text CHECK (delivery_address IS NULL OR char_length(delivery_address) <= 300),
  message text NOT NULL DEFAULT '' CHECK (char_length(message) <= 1000),
  status text NOT NULL DEFAULT 'new' CHECK (
    status IN ('new', 'contacted', 'confirmed', 'closed')
  ),
  handled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    fulfillment_method = 'pickup'
    OR (delivery_address IS NOT NULL AND char_length(btrim(delivery_address)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_inquiries_status_created
  ON public.inquiries (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at
  ON public.inquiries (created_at DESC);

-- 1d. Inventory Stock Audit Logs
CREATE TABLE IF NOT EXISTS public.stock_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  previous_qty numeric(10, 2) NOT NULL,
  new_qty numeric(10, 2) NOT NULL,
  previous_status text NOT NULL,
  new_status text NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_logs_product_created
  ON public.stock_logs (product_id, created_at DESC);

-- 1e. Single-Row Farm Settings (contact channels, pickup hours, maps link)
CREATE TABLE IF NOT EXISTS public.farm_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  phone text NOT NULL DEFAULT '',
  viber text NOT NULL DEFAULT '',
  messenger_url text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  pickup_hours text NOT NULL DEFAULT '',
  delivery_areas text NOT NULL DEFAULT '',
  google_maps_url text NOT NULL DEFAULT '',
  reservation_expiry_hours integer NOT NULL DEFAULT 48 CHECK (
    reservation_expiry_hours >= 0 AND reservation_expiry_hours <= 720
  ),
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. ENABLE ROW-LEVEL SECURITY ON ALL TABLES IMMEDIATELY
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farm_settings ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. TRIGGERS & SECURITY-DEFINER HELPERS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_farm_settings_updated_at ON public.farm_settings;
CREATE TRIGGER trg_farm_settings_updated_at
  BEFORE UPDATE ON public.farm_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Server-side anti-spam rate-limit trigger on public.inquiries.
-- ALLOWS: Normal buyers submitting up to 3 inquiries per 5 minutes from the same contact
--         (and up to 30 inquiries per 10 minutes globally across the farm).
-- BLOCKS: Direct REST API spam floods even if an attacker bypasses the React UI.
CREATE OR REPLACE FUNCTION public.check_inquiry_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_norm_contact text := lower(regexp_replace(coalesce(NEW.contact_info, ''), '\s+', '', 'g'));
  v_contact_recent integer;
  v_global_recent integer;
BEGIN
  SELECT count(*)
    INTO v_contact_recent
    FROM public.inquiries
   WHERE created_at > now() - interval '5 minutes'
     AND lower(regexp_replace(contact_info, '\s+', '', 'g')) = v_norm_contact;

  IF v_contact_recent >= 3 THEN
    RAISE EXCEPTION 'Inquiry rate limit exceeded for this contact. Please try again in a few minutes.'
      USING ERRCODE = 'P0001';
  END IF;

  SELECT count(*)
    INTO v_global_recent
    FROM public.inquiries
   WHERE created_at > now() - interval '10 minutes';

  IF v_global_recent >= 30 THEN
    RAISE EXCEPTION 'Inquiry rate limit reached temporarily. Please message Densan Farm on Facebook.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_inquiries_rate_limit ON public.inquiries;
CREATE TRIGGER trg_inquiries_rate_limit
  BEFORE INSERT ON public.inquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.check_inquiry_rate_limit();

-- Automatically create a profile row whenever an owner account is created in Supabase Auth.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, roles, is_active)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email, 'Farm Owner'),
    ARRAY['admin']::text[],
    true
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Anti-recursion RLS helper: verifies the caller is signed in, active, and holds at least one allowed role.
CREATE OR REPLACE FUNCTION public.is_active_staff(
  allowed_roles text[] DEFAULT ARRAY['admin', 'inventory', 'sales', 'marketing']::text[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_active = true
      AND p.roles && allowed_roles
  );
$$;

-- Helper checking specifically for the 'admin' role.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_active_staff(ARRAY['admin']::text[]);
$$;

-- ----------------------------------------------------------------------------
-- 4. RLS POLICIES (WITH PLAIN-ENGLISH AUDIT COMMENTS)
-- ----------------------------------------------------------------------------

-- === PROFILES ===
-- ALLOWS: Signed-in staff to read ONLY their own profile row.
-- BLOCKS: Public visitors (anon) from reading any profiles; staff from reading other staff profiles.
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- ALLOWS: Admins ('admin' role + active) to read, create, update, and delete any profile.
-- BLOCKS: Non-admin staff and public visitors from editing roles, deactivating accounts, or adding profiles.
CREATE POLICY "profiles_admin_all"
  ON public.profiles
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- === PRODUCTS ===
-- ALLOWS: Public visitors (anon) and signed-in users to read ONLY published products (is_published = true).
-- BLOCKS: Public visitors from seeing hidden/draft products (is_published = false).
CREATE POLICY "products_public_select_published"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

-- ALLOWS: Active staff (any role) to read ALL products, including hidden/unpublished rows.
-- BLOCKS: Deactivated staff or public visitors from reading hidden rows.
CREATE POLICY "products_staff_select_all"
  ON public.products
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff());

-- ALLOWS: Active staff (admin, inventory, sales, marketing) to create new products.
-- BLOCKS: Public visitors or deactivated staff from inserting products.
CREATE POLICY "products_staff_insert"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_staff());

-- ALLOWS: Active staff (admin, inventory, sales, marketing) to edit product details, prices, stock, and visibility.
-- BLOCKS: Public visitors or deactivated staff from altering inventory.
CREATE POLICY "products_staff_update"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_active_staff())
  WITH CHECK (public.is_active_staff());

-- ALLOWS: Only active 'admin' users to permanently delete products.
-- BLOCKS: Non-admin staff and public visitors from deleting products (prefer is_published = false instead).
CREATE POLICY "products_admin_delete"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- === INQUIRIES ===
-- ALLOWS: Public visitors (anon) or signed-in users to submit a NEW inquiry ONLY with status = 'new' and handled_by IS NULL.
-- BLOCKS: Anyone from forging an already-confirmed inquiry or reading other buyers' inquiries.
CREATE POLICY "inquiries_public_insert_new"
  ON public.inquiries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'new' AND handled_by IS NULL);

-- ALLOWS: Active staff (admin, inventory, sales) to read buyer inquiries.
-- BLOCKS: Public visitors (anon) from reading buyer names, phone numbers, or delivery addresses.
CREATE POLICY "inquiries_staff_select"
  ON public.inquiries
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff(ARRAY['admin', 'inventory', 'sales']::text[]));

-- ALLOWS: Active staff (admin, inventory, sales) to update inquiry status and handled_by.
-- BLOCKS: Public visitors or marketing-only staff from altering inquiries.
CREATE POLICY "inquiries_staff_update"
  ON public.inquiries
  FOR UPDATE
  TO authenticated
  USING (public.is_active_staff(ARRAY['admin', 'inventory', 'sales']::text[]))
  WITH CHECK (public.is_active_staff(ARRAY['admin', 'inventory', 'sales']::text[]));

-- ALLOWS: Only active 'admin' users to delete inquiries.
-- BLOCKS: Non-admin staff and public visitors from deleting inquiry records.
CREATE POLICY "inquiries_admin_delete"
  ON public.inquiries
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- === STOCK_LOGS ===
-- ALLOWS: Active staff (admin, inventory, sales) to view stock change history.
-- BLOCKS: Public visitors (anon) from reading internal inventory audit logs.
CREATE POLICY "stock_logs_staff_select"
  ON public.stock_logs
  FOR SELECT
  TO authenticated
  USING (public.is_active_staff(ARRAY['admin', 'inventory', 'sales']::text[]));

-- ALLOWS: Active staff (admin, inventory, sales) to append new stock audit entries.
-- BLOCKS: Public visitors from writing logs; nobody except admin can delete logs.
CREATE POLICY "stock_logs_staff_insert"
  ON public.stock_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_staff(ARRAY['admin', 'inventory', 'sales']::text[]));

-- ALLOWS: Only active 'admin' users to delete stock_logs (normally append-only).
CREATE POLICY "stock_logs_admin_delete"
  ON public.stock_logs
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- === FARM_SETTINGS ===
-- ALLOWS: Public visitors (anon) and signed-in users to read farm contact info, pickup hours, and Google Maps link.
-- BLOCKS: Public visitors from modifying farm settings.
CREATE POLICY "farm_settings_public_select"
  ON public.farm_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- ALLOWS: Active staff (admin, marketing) to update farm settings row.
-- BLOCKS: Public visitors or non-admin/non-marketing staff from changing contact numbers or links.
CREATE POLICY "farm_settings_staff_update"
  ON public.farm_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_active_staff(ARRAY['admin', 'marketing']::text[]))
  WITH CHECK (public.is_active_staff(ARRAY['admin', 'marketing']::text[]));

-- ALLOWS: Only active 'admin' users to insert or delete the farm_settings row.
CREATE POLICY "farm_settings_admin_insert"
  ON public.farm_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "farm_settings_admin_delete"
  ON public.farm_settings
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. ATOMIC MEAT STOCK DEDUCTION RPC
-- ----------------------------------------------------------------------------
-- Marks a meat inquiry as 'confirmed', deducts products.stock_qty (floored at 0),
-- auto-updates products.status ('sold_out' if 0, 'low_stock' if <= threshold, else 'available'),
-- and records a stock_logs entry inside a single transaction.
CREATE OR REPLACE FUNCTION public.confirm_meat_inquiry_and_deduct(
  p_inquiry_id uuid,
  p_deduct_qty numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inquiry public.inquiries%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_qty_to_deduct numeric(10, 2);
  v_prev_qty numeric(10, 2);
  v_new_qty numeric(10, 2);
  v_prev_status text;
  v_new_status text;
  v_staff_id uuid := auth.uid();
BEGIN
  IF NOT public.is_active_staff(ARRAY['admin', 'inventory', 'sales']::text[]) THEN
    RAISE EXCEPTION 'Unauthorized: active staff role required';
  END IF;

  SELECT * INTO v_inquiry
  FROM public.inquiries
  WHERE id = p_inquiry_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inquiry not found';
  END IF;

  IF v_inquiry.status IN ('confirmed', 'closed') THEN
    RAISE EXCEPTION 'Inquiry is already %', v_inquiry.status;
  END IF;

  IF v_inquiry.product_id IS NULL THEN
    UPDATE public.inquiries
    SET status = 'confirmed',
        handled_by = v_staff_id
    WHERE id = p_inquiry_id;

    RETURN jsonb_build_object(
      'inquiry_id', p_inquiry_id,
      'inquiry_status', 'confirmed',
      'stock_deducted', false
    );
  END IF;

  SELECT * INTO v_product
  FROM public.products
  WHERE id = v_inquiry.product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Linked product not found';
  END IF;

  v_qty_to_deduct := GREATEST(COALESCE(p_deduct_qty, v_inquiry.requested_qty, 1), 0);
  v_prev_qty := v_product.stock_qty;
  v_new_qty := GREATEST(v_prev_qty - v_qty_to_deduct, 0);
  v_prev_status := v_product.status;

  IF v_product.listing_type = 'meat' THEN
    IF v_new_qty <= 0 THEN
      v_new_status := 'sold_out';
    ELSIF v_new_qty <= v_product.low_stock_threshold THEN
      v_new_status := 'low_stock';
    ELSE
      v_new_status := 'available';
    END IF;
  ELSE
    v_new_status := CASE WHEN v_new_qty <= 0 THEN 'sold' ELSE v_product.status END;
  END IF;

  UPDATE public.products
  SET stock_qty = v_new_qty,
      status = v_new_status,
      updated_by = v_staff_id
  WHERE id = v_product.id;

  UPDATE public.inquiries
  SET status = 'confirmed',
      handled_by = v_staff_id
  WHERE id = p_inquiry_id;

  INSERT INTO public.stock_logs (
    product_id,
    changed_by,
    previous_qty,
    new_qty,
    previous_status,
    new_status,
    note
  ) VALUES (
    v_product.id,
    v_staff_id,
    v_prev_qty,
    v_new_qty,
    v_prev_status,
    v_new_status,
    format('Confirmed inquiry %s (-%s %s)', p_inquiry_id, v_qty_to_deduct, v_product.unit)
  );

  RETURN jsonb_build_object(
    'inquiry_id', p_inquiry_id,
    'inquiry_status', 'confirmed',
    'product_id', v_product.id,
    'previous_qty', v_prev_qty,
    'new_qty', v_new_qty,
    'new_status', v_new_status,
    'stock_deducted', true
  );
END;
$$;

-- Automatically release reserved livestock that have exceeded reservation_expiry_hours.
-- Safe to call from both public catalog reads and /admin reads.
CREATE OR REPLACE FUNCTION public.release_expired_reservations()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expiry_hours integer := 48;
  v_rec record;
  v_released_count integer := 0;
BEGIN
  SELECT coalesce(reservation_expiry_hours, 48)
    INTO v_expiry_hours
    FROM public.farm_settings
   WHERE id = 1;

  IF v_expiry_hours IS NULL OR v_expiry_hours <= 0 THEN
    RETURN 0;
  END IF;

  FOR v_rec IN
    SELECT id, stock_qty, status, details
      FROM public.products
     WHERE listing_type = 'livestock'
       AND status = 'reserved'
       AND coalesce(
             CASE
               WHEN (details->>'reserved_at') ~ '^\d{4}-\d{2}-\d{2}'
               THEN (details->>'reserved_at')::timestamptz
               ELSE NULL
             END,
             updated_at
           ) <= now() - make_interval(hours => v_expiry_hours)
  LOOP
    UPDATE public.products
       SET status = 'available',
           details = coalesce(v_rec.details, '{}'::jsonb) - 'reserved_at'
     WHERE id = v_rec.id;

    INSERT INTO public.stock_logs (
      product_id, changed_by, previous_qty, new_qty, previous_status, new_status, note
    )
    VALUES (
      v_rec.id,
      NULL,
      v_rec.stock_qty,
      v_rec.stock_qty,
      'reserved',
      'available',
      format('Reservation auto-expired after %sh', v_expiry_hours)
    );

    v_released_count := v_released_count + 1;
  END LOOP;

  RETURN v_released_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.release_expired_reservations() TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. STORAGE BUCKET & POLICIES: product-photos
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-photos',
  'product-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- ALLOWS: Public visitors (anon) and signed-in users to view product photos in 'product-photos'.
-- BLOCKS: Public visitors from listing/modifying other buckets.
CREATE POLICY "product_photos_public_read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-photos');

-- ALLOWS: Active staff to upload new product photos into 'product-photos'.
-- BLOCKS: Public visitors or deactivated staff from uploading files.
CREATE POLICY "product_photos_staff_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-photos'
    AND public.is_active_staff()
  );

-- ALLOWS: Active staff to replace/update existing files in 'product-photos'.
CREATE POLICY "product_photos_staff_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-photos'
    AND public.is_active_staff()
  )
  WITH CHECK (
    bucket_id = 'product-photos'
    AND public.is_active_staff()
  );

-- ALLOWS: Only active 'admin' users to delete files from 'product-photos'.
CREATE POLICY "product_photos_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-photos'
    AND public.is_admin()
  );
