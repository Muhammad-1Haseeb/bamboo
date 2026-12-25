-- ====================================================================
-- PATCH: Fix status check constraints on existing tables
-- The migration uses CREATE TABLE IF NOT EXISTS, so existing tables
-- keep their OLD constraints. This patch drops and recreates them.
-- ====================================================================

-- 1. ORDERS: allow all lifecycle statuses including 'placed' and 'pending'
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check CHECK (status IN (
  'placed', 'accepted', 'preparing', 'ready', 'served',
  'completed', 'cancelled', 'rejected', 'pending'
));

-- 2. RESERVATIONS: allow 'confirmed' (used by code) plus 'approved' (legacy)
ALTER TABLE public.reservations DROP CONSTRAINT IF EXISTS reservations_status_check;
ALTER TABLE public.reservations ADD CONSTRAINT reservations_status_check CHECK (status IN (
  'pending', 'approved', 'confirmed', 'rejected', 'cancelled', 'seated', 'completed'
));

-- 3. HUTS: allow legacy 'free'/'occupied' (already patched, but idempotent)
ALTER TABLE public.huts DROP CONSTRAINT IF EXISTS huts_status_check;
ALTER TABLE public.huts ADD CONSTRAINT huts_status_check CHECK (status IN (
  'available', 'free', 'reserved', 'occupied', 'occupied_waiting', 'occupied_ordered',
  'occupied_preparing', 'occupied_served', 'occupied_bill_pending', 'payment_pending', 'cleaning'
));

-- 4. TABLES: allow legacy 'free'/'occupied' (already patched, but idempotent)
ALTER TABLE public.tables DROP CONSTRAINT IF EXISTS tables_status_check;
ALTER TABLE public.tables ADD CONSTRAINT tables_status_check CHECK (status IN (
  'available', 'free', 'reserved', 'occupied', 'occupied_waiting', 'occupied_ordered',
  'occupied_preparing', 'occupied_served', 'occupied_bill_pending', 'payment_pending', 'cleaning'
));

-- 5. SERVICE REQUESTS: allow all statuses
ALTER TABLE public.service_requests DROP CONSTRAINT IF EXISTS service_requests_status_check;
ALTER TABLE public.service_requests ADD CONSTRAINT service_requests_status_check CHECK (status IN (
  'pending', 'acknowledged', 'in_progress', 'completed', 'cancelled'
));

-- 6. PAYMENTS: allow all statuses
ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_status_check CHECK (status IN (
  'pending_verification', 'completed', 'rejected', 'pending', 'refunded'
));
