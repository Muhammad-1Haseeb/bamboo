-- ====================================================================
-- BAMBOO BITES: COMPLETE REAL RESTAURANT MANAGEMENT SYSTEM SCHEMA
-- Production Schema for Open-Air Bamboo Hut & Table Restaurant (Supabase)
-- Single Source of Truth: ZERO dummy categories, ZERO dummy products,
-- ZERO dummy tables, ZERO dummy huts, and ZERO dummy orders.
-- 100% Idempotent: Safe to execute multiple times in Supabase SQL Editor.
-- ====================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. RESTAURANT SETTINGS (Single configuration record)
CREATE TABLE IF NOT EXISTS public.settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  restaurant_name TEXT NOT NULL DEFAULT 'Bamboo Bites',
  restaurant_name_ur TEXT DEFAULT 'Bamboo Bites',
  logo_url TEXT,
  currency TEXT NOT NULL DEFAULT 'PKR',
  currency_symbol TEXT NOT NULL DEFAULT 'Rs.',
  tax_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.0,
  service_charge_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.0,
  opening_time TEXT NOT NULL DEFAULT '12:00 PM',
  closing_time TEXT NOT NULL DEFAULT '01:00 AM',
  is_ordering_enabled BOOLEAN NOT NULL DEFAULT true,
  is_dinein_enabled BOOLEAN NOT NULL DEFAULT true,
  is_takeaway_enabled BOOLEAN NOT NULL DEFAULT true,
  is_delivery_enabled BOOLEAN NOT NULL DEFAULT false,
  is_reservations_enabled BOOLEAN NOT NULL DEFAULT true,
  contact_phone TEXT DEFAULT '+92 300 1234567',
  address TEXT DEFAULT 'Bamboo Grove Lawn, Off Ring Road, Lahore, Pakistan',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. PROFILES (Staff Roles: Owner/Admin, Waiter/Captain, Kitchen Chef, Customer)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'waiter', 'kitchen', 'customer')) DEFAULT 'customer',
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. SEATING AREAS (e.g. East Lawn, Verandah, Central Walkway, Family Enclave)
CREATE TABLE IF NOT EXISTS public.seating_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  name_ur TEXT,
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. TABLES (Indoor & Open-Air Dining Tables)
CREATE TABLE IF NOT EXISTS public.tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  capacity INTEGER NOT NULL DEFAULT 4,
  area_id UUID REFERENCES public.seating_areas(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN (
    'available',
    'reserved',
    'occupied_waiting',
    'occupied_ordered',
    'occupied_preparing',
    'occupied_served',
    'occupied_bill_pending',
    'payment_pending',
    'cleaning'
  )),
  current_order_id UUID,
  location_note TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. HUTS (Outdoor Gazebos / Bamboo Cabanas)
CREATE TABLE IF NOT EXISTS public.huts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hut_number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_ur TEXT,
  code TEXT NOT NULL UNIQUE,
  capacity INTEGER NOT NULL DEFAULT 6,
  area_id UUID REFERENCES public.seating_areas(id) ON DELETE SET NULL,
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN (
    'available',
    'reserved',
    'occupied_waiting',
    'occupied_ordered',
    'occupied_preparing',
    'occupied_served',
    'occupied_bill_pending',
    'payment_pending',
    'cleaning'
  )),
  current_order_id UUID,
  location_note TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. CATEGORIES (Created and managed dynamically by Admin)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_ur TEXT,
  description TEXT,
  image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. PRODUCTS (Menu Dishes created and managed dynamically by Admin)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  name_ur TEXT,
  description TEXT,
  description_ur TEXT,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  image_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_veg BOOLEAN NOT NULL DEFAULT false,
  spice_level INTEGER NOT NULL DEFAULT 0 CHECK (spice_level BETWEEN 0 AND 3),
  prep_time_minutes INTEGER DEFAULT 25,
  kitchen_station TEXT DEFAULT 'Main Kitchen',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. PRODUCT IMAGES (Support for multiple images per product)
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. PRODUCT VARIANTS (Sizes & Portions, e.g. Half 0.5kg vs Full 1kg)
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_ur TEXT,
  price_delta NUMERIC(10,2) NOT NULL DEFAULT 0,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. PRODUCT ADD-ONS (Extras, e.g. Desi Ghee, Extra Cheese, Side Raita)
CREATE TABLE IF NOT EXISTS public.product_addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_ur TEXT,
  price_delta NUMERIC(10,2) NOT NULL DEFAULT 0,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. RESERVATIONS (Customer booking requests with concurrency protection)
CREATE TABLE IF NOT EXISTS public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  party_size INTEGER NOT NULL CHECK (party_size > 0),
  reservation_date DATE NOT NULL,
  reservation_time TEXT NOT NULL,
  table_id UUID REFERENCES public.tables(id) ON DELETE SET NULL,
  hut_id UUID REFERENCES public.huts(id) ON DELETE SET NULL,
  seating_preference TEXT NOT NULL DEFAULT 'hut' CHECK (seating_preference IN ('hut', 'table', 'any')),
  special_requests TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
    'pending',
    'approved',
    'rejected',
    'cancelled',
    'seated',
    'completed'
  )),
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. SEATING SESSIONS (Tracks dining lifecycle from seating to payment settlement)
CREATE TABLE IF NOT EXISTS public.seating_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_type TEXT NOT NULL CHECK (resource_type IN ('table', 'hut')),
  table_id UUID REFERENCES public.tables(id) ON DELETE CASCADE,
  hut_id UUID REFERENCES public.huts(id) ON DELETE CASCADE,
  customer_name TEXT,
  customer_phone TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'bill_pending', 'payment_pending', 'closed')),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  closed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- 14. ORDERS (Real dining, takeaway & delivery orders)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number SERIAL,
  table_id UUID REFERENCES public.tables(id) ON DELETE RESTRICT,
  hut_id UUID REFERENCES public.huts(id) ON DELETE RESTRICT,
  session_id UUID REFERENCES public.seating_sessions(id) ON DELETE SET NULL,
  order_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  order_type TEXT NOT NULL DEFAULT 'dine_in' CHECK (order_type IN ('dine_in', 'takeaway', 'delivery')),
  status TEXT NOT NULL DEFAULT 'placed' CHECK (status IN (
    'placed',
    'accepted',
    'preparing',
    'ready',
    'served',
    'completed',
    'cancelled',
    'rejected',
    'pending'
  )),
  customer_name TEXT,
  customer_phone TEXT,
  notes TEXT,
  rejection_reason TEXT,
  cancellation_reason TEXT,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0.0,
  tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  service_charge_rate NUMERIC(5,2) NOT NULL DEFAULT 0.0,
  service_charge_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. ORDER ITEMS (Immutable price & configuration snapshot)
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  name_snapshot TEXT NOT NULL,
  unit_price_snapshot NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  variant_snapshot JSONB DEFAULT '{}'::jsonb,
  addons_snapshot JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  item_total NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 16. ORDER EVENTS (Audit log of every order lifecycle transition)
CREATE TABLE IF NOT EXISTS public.order_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'customer',
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 17. PAYMENTS (Cash, Card, Bank Transfer, EasyPaisa, JazzCash)
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  amount NUMERIC(10,2) NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'card', 'bank_transfer', 'easypaisa', 'jazzcash', 'other')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending_verification', 'completed', 'rejected')),
  proof_image_url TEXT,
  transaction_reference TEXT,
  received_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  verified_at TIMESTAMPTZ
);

-- 18. SERVICE REQUESTS (Call Waiter / Request Bill)
CREATE TABLE IF NOT EXISTS public.service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID REFERENCES public.tables(id) ON DELETE CASCADE,
  hut_id UUID REFERENCES public.huts(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  request_type TEXT NOT NULL CHECK (request_type IN ('call_waiter', 'request_bill', 'water_refill', 'clean_table')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'acknowledged', 'in_progress', 'completed', 'cancelled')),
  notes TEXT,
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- 19. LIVE NOTIFICATIONS (Realtime in-app alerts for Admin & Staff)
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_role TEXT NOT NULL DEFAULT 'admin' CHECK (recipient_role IN ('admin', 'waiter', 'kitchen', 'all')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'order' CHECK (type IN ('order', 'reservation', 'service', 'payment', 'system')),
  reference_id TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 20. AUDIT LOGS (Sensitive actions like price changes, cancellations, refunds)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ====================================================================
-- BACKWARD COMPATIBILITY VIEWS (for existing table & column references)
-- ====================================================================
CREATE OR REPLACE VIEW public.menu_categories AS
  SELECT id, name, name_ur, display_order, is_active, NULL::text AS icon, created_at
  FROM public.categories;

CREATE OR REPLACE VIEW public.menu_items AS
  SELECT id, category_id, name, name_ur, description, description_ur,
         price, image_url, is_available, is_veg, spice_level, display_order,
         created_at, updated_at
  FROM public.products;

-- ====================================================================
-- INDEXES FOR HIGH-THROUGHPUT OPERATIONS & REPORTING
-- ====================================================================
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_table_id ON public.orders(table_id);
CREATE INDEX IF NOT EXISTS idx_orders_hut_id ON public.orders(hut_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_token ON public.orders(order_token);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON public.order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_reservations_date ON public.reservations(reservation_date);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON public.reservations(status);
CREATE INDEX IF NOT EXISTS idx_service_requests_status ON public.service_requests(status);
CREATE INDEX IF NOT EXISTS idx_tables_code ON public.tables(code);
CREATE INDEX IF NOT EXISTS idx_huts_code ON public.huts(code);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(is_read) WHERE is_read = false;

-- ====================================================================
-- HELPER FUNCTIONS FOR ROLE-BASED ACCESS CONTROL
-- ====================================================================
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_active = true AND role IN ('admin', 'waiter', 'kitchen')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_active = true AND role = 'admin'
  );
$$;

-- ====================================================================
-- AUTH TRIGGER: AUTO-CREATE PROFILE ON USER SIGNUP
-- The very first registered user automatically becomes the Owner ('admin')!
-- ====================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
  v_role TEXT;
BEGIN
  -- All new accounts are customers by default. Promote staff/owner via SQL or Staff Management.
  v_role := 'customer';

  INSERT INTO public.profiles (id, full_name, role, phone, is_active)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1), 'Staff Member'),
    v_role,
    NEW.raw_user_meta_data->>'phone',
    true
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ====================================================================
-- BUSINESS LOGIC: SERVER-SIDE SECURE ORDER PLACEMENT (SECURITY DEFINER)
-- Prevents price tampering. Calculates subtotal, tax, service, grand total.
-- ====================================================================
CREATE OR REPLACE FUNCTION public.place_order(
  p_table_id UUID DEFAULT NULL,
  p_hut_id UUID DEFAULT NULL,
  p_customer_name TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_order_type TEXT DEFAULT 'dine_in',
  p_items JSONB DEFAULT '[]'::jsonb,
  p_existing_order_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_settings RECORD;
  v_recent_order_count INTEGER;
  v_order_id UUID;
  v_order_token TEXT;
  v_order_number INTEGER;
  v_subtotal NUMERIC(10,2) := 0;
  v_tax_amount NUMERIC(10,2) := 0;
  v_service_charge_amount NUMERIC(10,2) := 0;
  v_total NUMERIC(10,2) := 0;
  v_item JSONB;
  v_product RECORD;
  v_variant RECORD;
  v_addon JSONB;
  v_addon_record RECORD;
  v_item_unit_price NUMERIC(10,2);
  v_item_total NUMERIC(10,2);
  v_item_qty INTEGER;
  v_variant_snapshot JSONB;
  v_addons_snapshot JSONB;
BEGIN
  -- 1. Check Restaurant Settings
  SELECT * INTO v_settings FROM public.settings WHERE id = 1;
  IF v_settings.is_ordering_enabled IS NOT TRUE THEN
    RAISE EXCEPTION 'Kitchen is currently not accepting new orders.';
  END IF;

  -- 2. Validate Resource (Must specify Table or Hut if dine_in)
  IF p_order_type = 'dine_in' AND p_table_id IS NULL AND p_hut_id IS NULL THEN
    RAISE EXCEPTION 'Please specify a dining table or hut.';
  END IF;

  -- 3. Abuse Protection / Rate Limiting (max 4 orders per seating in 1 minute)
  IF p_existing_order_id IS NULL THEN
    SELECT COUNT(*) INTO v_recent_order_count
    FROM public.orders
    WHERE (table_id = p_table_id OR (table_id IS NULL AND p_table_id IS NULL))
      AND (hut_id = p_hut_id OR (hut_id IS NULL AND p_hut_id IS NULL))
      AND created_at >= (now() - INTERVAL '1 minute');

    IF v_recent_order_count >= 4 THEN
      RAISE EXCEPTION 'Too many orders submitted in a short time. Please wait a moment.';
    END IF;
  END IF;

  -- 4. Validate Items Array
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item.';
  END IF;

  -- 5. Handle New Order vs Append to Existing Order
  IF p_existing_order_id IS NOT NULL THEN
    SELECT id, order_token, order_number, subtotal
    INTO v_order_id, v_order_token, v_order_number, v_subtotal
    FROM public.orders
    WHERE id = p_existing_order_id
      AND status IN ('pending', 'accepted', 'preparing');

    IF v_order_id IS NULL THEN
      RAISE EXCEPTION 'Cannot add items to this order because it has already been served, completed, or cancelled.';
    END IF;
  ELSE
    v_order_token := encode(gen_random_bytes(16), 'hex');
    INSERT INTO public.orders (
      table_id, hut_id, order_type, customer_name, customer_phone, notes,
      status, order_token, subtotal, tax_rate, tax_amount,
      service_charge_rate, service_charge_amount, total, is_paid
    ) VALUES (
      p_table_id, p_hut_id, p_order_type, p_customer_name, p_customer_phone, p_notes,
      'placed', v_order_token, 0, COALESCE(v_settings.tax_percentage, 0.0), 0,
      COALESCE(v_settings.service_charge_percentage, 0.0), 0, 0, false
    ) RETURNING id, order_number INTO v_order_id, v_order_number;

    -- Update Table or Hut status to occupied_ordered
    IF p_table_id IS NOT NULL THEN
      UPDATE public.tables
      SET status = 'occupied_ordered', current_order_id = v_order_id, updated_at = now()
      WHERE id = p_table_id AND status IN ('available', 'occupied_waiting');
    END IF;

    IF p_hut_id IS NOT NULL THEN
      UPDATE public.huts
      SET status = 'occupied_ordered', current_order_id = v_order_id, updated_at = now()
      WHERE id = p_hut_id AND status IN ('available', 'occupied_waiting');
    END IF;

    -- Create in-app notification for Kitchen & Admin
    INSERT INTO public.notifications (recipient_role, title, message, type, reference_id)
    VALUES (
      'admin',
      'New Order Received! #' || v_order_number,
      COALESCE(p_customer_name, 'Guest') || ' placed an order.',
      'order',
      v_order_id::text
    );
  END IF;

  -- 6. Process each order item with actual product price snapshots
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_item_qty := COALESCE((v_item->>'quantity')::INTEGER, 1);
    IF v_item_qty <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be greater than zero.';
    END IF;

    SELECT id, name, price, is_available
    INTO v_product
    FROM public.products
    WHERE id = (v_item->>'product_id')::UUID;

    IF v_product.id IS NULL THEN
      RAISE EXCEPTION 'Product not found.';
    END IF;

    IF v_product.is_available IS NOT TRUE THEN
      RAISE EXCEPTION 'Item "%" is currently marked sold out.', v_product.name;
    END IF;

    v_item_unit_price := v_product.price;
    v_variant_snapshot := '{}'::jsonb;
    v_addons_snapshot := '[]'::jsonb;

    -- Variant / size adjustment
    IF v_item ? 'variant_id' AND v_item->>'variant_id' IS NOT NULL THEN
      SELECT id, name, price_delta
      INTO v_variant
      FROM public.product_variants
      WHERE id = (v_item->>'variant_id')::UUID AND product_id = v_product.id;

      IF v_variant.id IS NOT NULL THEN
        v_item_unit_price := v_item_unit_price + v_variant.price_delta;
        v_variant_snapshot := jsonb_build_object(
          'id', v_variant.id,
          'name', v_variant.name,
          'price_delta', v_variant.price_delta
        );
      END IF;
    END IF;

    -- Add-ons adjustment
    IF v_item ? 'addons' AND jsonb_typeof(v_item->'addons') = 'array' THEN
      FOR v_addon IN SELECT * FROM jsonb_array_elements(v_item->'addons')
      LOOP
        SELECT id, name, price_delta
        INTO v_addon_record
        FROM public.product_addons
        WHERE id = (v_addon->>'addon_id')::UUID AND product_id = v_product.id;

        IF v_addon_record.id IS NOT NULL THEN
          v_item_unit_price := v_item_unit_price + v_addon_record.price_delta;
          v_addons_snapshot := v_addons_snapshot || jsonb_build_object(
            'id', v_addon_record.id,
            'name', v_addon_record.name,
            'price_delta', v_addon_record.price_delta
          );
        END IF;
      END LOOP;
    END IF;

    v_item_total := v_item_unit_price * v_item_qty;
    v_subtotal := v_subtotal + v_item_total;

    INSERT INTO public.order_items (
      order_id, product_id, name_snapshot, unit_price_snapshot,
      quantity, variant_snapshot, addons_snapshot, notes, item_total
    ) VALUES (
      v_order_id, v_product.id, v_product.name, v_item_unit_price,
      v_item_qty, v_variant_snapshot, v_addons_snapshot, v_item->>'notes', v_item_total
    );
  END LOOP;

  -- 7. Compute tax, service charge, and grand total
  v_tax_amount := ROUND((v_subtotal * (v_settings.tax_percentage / 100.0)), 2);
  v_service_charge_amount := ROUND((v_subtotal * (v_settings.service_charge_percentage / 100.0)), 2);
  v_total := v_subtotal + v_tax_amount + v_service_charge_amount;

  UPDATE public.orders
  SET subtotal = v_subtotal,
      tax_amount = v_tax_amount,
      service_charge_amount = v_service_charge_amount,
      total = v_total,
      updated_at = now()
  WHERE id = v_order_id;

  -- Record audit event
  INSERT INTO public.order_events (order_id, previous_status, new_status, actor_role, reason)
  VALUES (v_order_id, NULL, 'placed', 'customer', 'Order submitted via digital menu');

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'order_token', v_order_token,
    'subtotal', v_subtotal,
    'tax_amount', v_tax_amount,
    'service_charge_amount', v_service_charge_amount,
    'total', v_total
  );
END;
$$;

-- ====================================================================
-- BUSINESS LOGIC: TOKEN-BASED REALTIME LOOKUP FOR CUSTOMER
-- ====================================================================
CREATE OR REPLACE FUNCTION public.get_order_by_token(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_order RECORD;
  v_items JSONB;
  v_events JSONB;
  v_table RECORD;
  v_hut RECORD;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE order_token = p_token;
  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order not found');
  END IF;

  IF v_order.table_id IS NOT NULL THEN
    SELECT id, name, table_number, code INTO v_table FROM public.tables WHERE id = v_order.table_id;
  END IF;

  IF v_order.hut_id IS NOT NULL THEN
    SELECT id, name, name_ur, hut_number, code INTO v_hut FROM public.huts WHERE id = v_order.hut_id;
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(oi)), '[]'::jsonb)
  INTO v_items
  FROM (
    SELECT id, product_id, name_snapshot, unit_price_snapshot, quantity,
           variant_snapshot, addons_snapshot, notes, item_total
    FROM public.order_items
    WHERE order_id = v_order.id
    ORDER BY created_at ASC
  ) oi;

  SELECT COALESCE(jsonb_agg(row_to_json(oe)), '[]'::jsonb)
  INTO v_events
  FROM (
    SELECT id, previous_status, new_status, actor_role, reason, created_at
    FROM public.order_events
    WHERE order_id = v_order.id
    ORDER BY created_at ASC
  ) oe;

  RETURN jsonb_build_object(
    'success', true,
    'order', row_to_json(v_order),
    'table', row_to_json(v_table),
    'hut', row_to_json(v_hut),
    'items', v_items,
    'events', v_events
  );
END;
$$;

-- ====================================================================
-- BUSINESS LOGIC: PAYMENT SETTLEMENT & SAFE TABLE RELEASE
-- Never marks table/hut available while unpaid or active!
-- ====================================================================
CREATE OR REPLACE FUNCTION public.settle_payment_and_close_session(
  p_order_id UUID,
  p_amount NUMERIC(10,2),
  p_payment_method TEXT,
  p_transaction_reference TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_order RECORD;
  v_payment_id UUID;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id;
  IF v_order.id IS NULL THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  -- 1. Insert completed payment record
  INSERT INTO public.payments (
    order_id, amount, payment_method, status, transaction_reference,
    received_by, notes, verified_at
  ) VALUES (
    p_order_id, p_amount, p_payment_method, 'completed', p_transaction_reference,
    auth.uid(), p_notes, now()
  ) RETURNING id INTO v_payment_id;

  -- 2. Mark order as paid (only complete when already served)
  UPDATE public.orders
  SET is_paid = true,
      status = CASE WHEN status IN ('served', 'completed') THEN 'completed' ELSE status END,
      updated_at = now()
  WHERE id = p_order_id;

  -- 3. Release Table only when dining is finished
  IF v_order.status IN ('served', 'completed') AND v_order.table_id IS NOT NULL THEN
    UPDATE public.tables
    SET status = 'available',
        current_order_id = NULL,
        updated_at = now()
    WHERE id = v_order.table_id;
  END IF;

  -- 4. Release Hut only when dining is finished
  IF v_order.status IN ('served', 'completed') AND v_order.hut_id IS NOT NULL THEN
    UPDATE public.huts
    SET status = 'available',
        current_order_id = NULL,
        updated_at = now()
    WHERE id = v_order.hut_id;
  END IF;

  -- 5. Close seating session only when dining is finished
  IF v_order.status IN ('served', 'completed') AND v_order.session_id IS NOT NULL THEN
    UPDATE public.seating_sessions
    SET status = 'closed',
        closed_at = now(),
        closed_by = auth.uid()
    WHERE id = v_order.session_id;
  END IF;

  -- 6. Audit event
  INSERT INTO public.order_events (order_id, previous_status, new_status, changed_by, actor_role, reason)
  VALUES (
    p_order_id,
    v_order.status,
    CASE WHEN v_order.status IN ('served', 'completed') THEN 'completed' ELSE v_order.status END,
    auth.uid(),
    'staff',
    CASE WHEN v_order.status IN ('served', 'completed')
         THEN 'Bill settled and session closed'
         ELSE 'Payment received (order still in progress)'
    END
  );

  RETURN jsonb_build_object(
    'success', true,
    'payment_id', v_payment_id,
    'order_id', p_order_id,
    'status', 'completed'
  );
END;
$$;

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Strict server-side access control separating customer and admin data.
-- ====================================================================
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seating_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.huts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seating_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. SETTINGS
DROP POLICY IF EXISTS "Public can view settings" ON public.settings;
CREATE POLICY "Public can view settings" ON public.settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can update settings" ON public.settings;
CREATE POLICY "Admins can update settings" ON public.settings FOR ALL USING (public.is_admin());

-- 2. PROFILES
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Staff can read active profiles" ON public.profiles;
CREATE POLICY "Staff can read active profiles" ON public.profiles FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS "Admins have full access to profiles" ON public.profiles;
CREATE POLICY "Admins have full access to profiles" ON public.profiles FOR ALL USING (public.is_admin());

-- 3. SEATING AREAS
DROP POLICY IF EXISTS "Public can view seating areas" ON public.seating_areas;
CREATE POLICY "Public can view seating areas" ON public.seating_areas FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage seating areas" ON public.seating_areas;
CREATE POLICY "Admins can manage seating areas" ON public.seating_areas FOR ALL USING (public.is_admin());

-- 4. TABLES
DROP POLICY IF EXISTS "Public can view active tables" ON public.tables;
CREATE POLICY "Public can view active tables" ON public.tables FOR SELECT USING (true);

DROP POLICY IF EXISTS "Staff can update table status" ON public.tables;
CREATE POLICY "Staff can update table status" ON public.tables FOR UPDATE USING (public.is_staff());

DROP POLICY IF EXISTS "Admins can manage tables" ON public.tables;
CREATE POLICY "Admins can manage tables" ON public.tables FOR ALL USING (public.is_admin());

-- 5. HUTS
DROP POLICY IF EXISTS "Public can view active huts" ON public.huts;
CREATE POLICY "Public can view active huts" ON public.huts FOR SELECT USING (true);

DROP POLICY IF EXISTS "Staff can update hut status" ON public.huts;
CREATE POLICY "Staff can update hut status" ON public.huts FOR UPDATE USING (public.is_staff());

DROP POLICY IF EXISTS "Admins can manage huts" ON public.huts;
CREATE POLICY "Admins can manage huts" ON public.huts FOR ALL USING (public.is_admin());

-- 6. CATEGORIES
DROP POLICY IF EXISTS "Public can view active categories" ON public.categories;
CREATE POLICY "Public can view active categories" ON public.categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
CREATE POLICY "Admins can manage categories" ON public.categories FOR ALL USING (public.is_admin());

-- 7. PRODUCTS & IMAGES & VARIANTS & ADDONS
DROP POLICY IF EXISTS "Public can view active products" ON public.products;
CREATE POLICY "Public can view active products" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Staff can toggle product availability" ON public.products;
CREATE POLICY "Staff can toggle product availability" ON public.products FOR UPDATE USING (public.is_staff());

DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
CREATE POLICY "Admins can manage products" ON public.products FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public can view product images" ON public.product_images;
CREATE POLICY "Public can view product images" ON public.product_images FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage product images" ON public.product_images;
CREATE POLICY "Admins can manage product images" ON public.product_images FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public can view product variants" ON public.product_variants;
CREATE POLICY "Public can view product variants" ON public.product_variants FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage product variants" ON public.product_variants;
CREATE POLICY "Admins can manage product variants" ON public.product_variants FOR ALL USING (public.is_admin());

DROP POLICY IF EXISTS "Public can view product addons" ON public.product_addons;
CREATE POLICY "Public can view product addons" ON public.product_addons FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage product addons" ON public.product_addons;
CREATE POLICY "Admins can manage product addons" ON public.product_addons FOR ALL USING (public.is_admin());

-- 8. RESERVATIONS
DROP POLICY IF EXISTS "Public can create reservations" ON public.reservations;
CREATE POLICY "Public can create reservations" ON public.reservations FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Staff can view reservations" ON public.reservations;
CREATE POLICY "Staff can view reservations" ON public.reservations FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS "Staff can update reservations" ON public.reservations;
CREATE POLICY "Staff can update reservations" ON public.reservations FOR UPDATE USING (public.is_staff());

DROP POLICY IF EXISTS "Admins can manage reservations" ON public.reservations;
CREATE POLICY "Admins can manage reservations" ON public.reservations FOR ALL USING (public.is_admin());

-- 9. ORDERS
DROP POLICY IF EXISTS "Staff can view orders" ON public.orders;
CREATE POLICY "Staff can view orders" ON public.orders FOR SELECT USING (
  public.is_staff()
);

DROP POLICY IF EXISTS "Staff can update orders" ON public.orders;
CREATE POLICY "Staff can update orders" ON public.orders FOR UPDATE USING (public.is_staff());

DROP POLICY IF EXISTS "Admins can delete orders" ON public.orders;
CREATE POLICY "Admins can delete orders" ON public.orders FOR DELETE USING (public.is_admin());

-- 10. ORDER ITEMS
DROP POLICY IF EXISTS "Staff can view order items" ON public.order_items;
CREATE POLICY "Staff can view order items" ON public.order_items FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS "Admins can manage order items" ON public.order_items;
CREATE POLICY "Admins can manage order items" ON public.order_items FOR ALL USING (public.is_admin());

-- 11. PAYMENTS
DROP POLICY IF EXISTS "Staff can view payments" ON public.payments;
CREATE POLICY "Staff can view payments" ON public.payments FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS "Staff can record payments" ON public.payments;
CREATE POLICY "Staff can record payments" ON public.payments FOR INSERT WITH CHECK (public.is_staff());

-- 12. SERVICE REQUESTS
DROP POLICY IF EXISTS "Public can create service requests" ON public.service_requests;
CREATE POLICY "Public can create service requests" ON public.service_requests FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public can read service requests" ON public.service_requests;
CREATE POLICY "Public can read service requests" ON public.service_requests FOR SELECT USING (true);

DROP POLICY IF EXISTS "Staff can update service requests" ON public.service_requests;
CREATE POLICY "Staff can update service requests" ON public.service_requests FOR UPDATE USING (public.is_staff());

-- 13. NOTIFICATIONS
DROP POLICY IF EXISTS "Staff can view notifications" ON public.notifications;
CREATE POLICY "Staff can view notifications" ON public.notifications FOR SELECT USING (public.is_staff());

DROP POLICY IF EXISTS "Staff can update notifications" ON public.notifications;
CREATE POLICY "Staff can update notifications" ON public.notifications FOR UPDATE USING (public.is_staff());

-- ====================================================================
-- STORAGE BUCKETS (Dishes, Huts, Payment Verification Proofs)
-- ====================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('menu-images', 'menu-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']),
  ('hut-images', 'hut-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']),
  ('payment-proofs', 'payment-proofs', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg'])
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public view menu images" ON storage.objects;
CREATE POLICY "Public view menu images" ON storage.objects FOR SELECT USING (bucket_id IN ('menu-images', 'hut-images', 'payment-proofs'));

DROP POLICY IF EXISTS "Authenticated upload images" ON storage.objects;
CREATE POLICY "Authenticated upload images" ON storage.objects FOR INSERT WITH CHECK (bucket_id IN ('menu-images', 'hut-images', 'payment-proofs'));

DROP POLICY IF EXISTS "Authenticated update images" ON storage.objects;
CREATE POLICY "Authenticated update images" ON storage.objects FOR UPDATE USING (bucket_id IN ('menu-images', 'hut-images', 'payment-proofs'));

-- ====================================================================
-- REALTIME SUBSCRIPTIONS
-- ====================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.orders; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.tables; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.huts; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.service_requests; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.reservations; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications; EXCEPTION WHEN duplicate_object THEN NULL; END;
  END IF;
END $$;

-- ====================================================================
-- ONLY MINIMAL INFRASTRUCTURE INITIALIZATION (ZERO DUMMY DATA)
-- The owner/admin will create real categories, dishes, tables and huts!
-- ====================================================================
INSERT INTO public.settings (
  id, restaurant_name, restaurant_name_ur, currency, currency_symbol,
  tax_percentage, service_charge_percentage, is_ordering_enabled,
  contact_phone, address, opening_time, closing_time
) VALUES (
  1, 'Bamboo Bites', 'Bamboo Bites', 'PKR', 'Rs.',
  0.0, 0.0, true,
  '+92 300 1234567', 'Bamboo Grove Lawn, Off Ring Road, Lahore, Pakistan',
  '12:00 PM', '01:00 AM'
) ON CONFLICT (id) DO UPDATE SET
  tax_percentage = 0.0,
  service_charge_percentage = 0.0,
  restaurant_name = EXCLUDED.restaurant_name,
  currency = EXCLUDED.currency;

-- Zero out taxes on any existing orders
UPDATE public.orders
SET tax_rate = 0, tax_amount = 0,
    service_charge_rate = 0, service_charge_amount = 0,
    total = subtotal,
    updated_at = now();

-- ====================================================================
-- SCHEMA PATCHES (idempotent): add columns if an older schema was used
-- ====================================================================
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

-- Allow legacy 'free'/'occupied' statuses for backward compatibility
ALTER TABLE public.tables DROP CONSTRAINT IF EXISTS tables_status_check;
ALTER TABLE public.tables ADD CONSTRAINT tables_status_check CHECK (status IN (
  'available', 'free', 'reserved', 'occupied', 'occupied_waiting', 'occupied_ordered',
  'occupied_preparing', 'occupied_served', 'occupied_bill_pending', 'payment_pending', 'cleaning'
));
ALTER TABLE public.huts DROP CONSTRAINT IF EXISTS huts_status_check;
ALTER TABLE public.huts ADD CONSTRAINT huts_status_check CHECK (status IN (
  'available', 'free', 'reserved', 'occupied', 'occupied_waiting', 'occupied_ordered',
  'occupied_preparing', 'occupied_served', 'occupied_bill_pending', 'payment_pending', 'cleaning'
));
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_popular BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_veg BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS spice_level INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS prep_time_minutes INTEGER DEFAULT 25;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS kitchen_station TEXT DEFAULT 'Main Kitchen';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.tables ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.huts ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;

-- ====================================================================
-- PATCH: Fix status check constraints on existing tables (idempotent)
-- ====================================================================
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check CHECK (status IN (
  'placed', 'accepted', 'preparing', 'ready', 'served',
  'completed', 'cancelled', 'rejected', 'pending'
));

ALTER TABLE public.reservations DROP CONSTRAINT IF EXISTS reservations_status_check;
ALTER TABLE public.reservations ADD CONSTRAINT reservations_status_check CHECK (status IN (
  'pending', 'approved', 'confirmed', 'rejected', 'cancelled', 'seated', 'completed'
));

ALTER TABLE public.service_requests DROP CONSTRAINT IF EXISTS service_requests_status_check;
ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_status_check CHECK (status IN (
  'pending', 'acknowledged', 'in_progress', 'completed', 'cancelled'
));

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_status_check CHECK (status IN (
  'pending_verification', 'completed', 'rejected', 'pending', 'refunded'
));
-- ====================================================================
-- CUSTOMER ORDER LOOKUP BY ORDER NUMBER + PHONE (fallback when token lost)
-- ====================================================================
CREATE OR REPLACE FUNCTION public.get_order_by_number_and_phone(p_order_number INTEGER, p_phone TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_order RECORD;
  v_items JSONB;
  v_events JSONB;
  v_table RECORD;
  v_hut RECORD;
  v_phone TEXT := regexp_replace(COALESCE(p_phone, ''), '[^0-9]', '', 'g');
BEGIN
  IF v_phone = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Phone number required');
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE order_number = p_order_number
    AND customer_phone IS NOT NULL
    AND regexp_replace(customer_phone, '[^0-9]', '', 'g') LIKE '%' || v_phone
  LIMIT 1;

  IF v_order.id IS NULL THEN
    -- Try suffix match the other way (entered phone contains stored phone)
    SELECT * INTO v_order
    FROM public.orders
    WHERE order_number = p_order_number
      AND customer_phone IS NOT NULL
      AND v_phone LIKE '%' || regexp_replace(customer_phone, '[^0-9]', '', 'g')
    LIMIT 1;
  END IF;

  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order not found. Check your order number and phone.');
  END IF;

  IF v_order.table_id IS NOT NULL THEN
    SELECT id, name, table_number, code INTO v_table FROM public.tables WHERE id = v_order.table_id;
  END IF;

  IF v_order.hut_id IS NOT NULL THEN
    SELECT id, name, name_ur, hut_number, code INTO v_hut FROM public.huts WHERE id = v_order.hut_id;
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(oi)), '[]'::jsonb)
  INTO v_items
  FROM (
    SELECT id, product_id, name_snapshot, unit_price_snapshot, quantity,
           variant_snapshot, addons_snapshot, notes, item_total
    FROM public.order_items
    WHERE order_id = v_order.id
    ORDER BY created_at ASC
  ) oi;

  SELECT COALESCE(jsonb_agg(row_to_json(oe)), '[]'::jsonb)
  INTO v_events
  FROM (
    SELECT id, previous_status, new_status, actor_role, reason, created_at
    FROM public.order_events
    WHERE order_id = v_order.id
    ORDER BY created_at ASC
  ) oe;

  RETURN jsonb_build_object(
    'success', true,
    'order', row_to_json(v_order),
    'table', row_to_json(v_table),
    'hut', row_to_json(v_hut),
    'items', v_items,
    'events', v_events
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_order_by_number_and_phone(INTEGER, TEXT) TO anon, authenticated;
