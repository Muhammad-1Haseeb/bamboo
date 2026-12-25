# Bamboo Bites - Supabase Database Setup Guide 🎋

Follow these steps to connect your Supabase project so your live restaurant operations, digital ordering, hut & table management, menu catalog, reservations, and billing receipts run live with PostgreSQL!

---

## Step 1: Run the Database Migration in Supabase

1. Open your [Supabase Dashboard](https://supabase.com/dashboard).
2. Click on your project and navigate to the **SQL Editor** (`>_` icon on the left sidebar).
3. Click **"New Query"**.
4. Open the file **`supabase/migration.sql`** in this repository.
5. Copy the entire file content, paste it into the Supabase SQL Editor, and click **"Run"** (`Cmd + Enter` / `Ctrl + Enter`).

> **What this initializes automatically (Zero Mock Data):**
> - ✅ Creates production PostgreSQL tables: `profiles`, `settings`, `seating_areas`, `tables`, `huts`, `categories`, `products`, `product_images`, `product_variants`, `product_addons`, `reservations`, `seating_sessions`, `orders`, `order_items`, `order_events`, `payments`, `service_requests`, `notifications`, `audit_logs`.
> - ✅ Secure server-side order calculation function `place_order(...)` preventing client-side price tampering.
> - ✅ Order tracking function `get_order_by_token(...)` so dining customers track orders via unguessable UUID tokens without signing up.
> - ✅ Payment settlement function `settle_payment_and_close_session(...)` ensuring tables/huts are safely released only when bills are cleared.
> - ✅ Full Row Level Security (RLS) policies protecting admin routes and data while allowing public menu reading and order placement.
> - ✅ Realtime publication (`supabase_realtime`) enabled for live order Kanban board, hut statuses, and waiter call alerts.
> - ✅ Storage buckets (`menu-images`, `hut-images`, `payment-proofs`) configured with public read and authenticated staff upload policies.
> - ✅ Pure production state with ZERO dummy products, ZERO dummy categories, and ZERO fake orders. Default settings are set to Pakistan PRA 16% sales tax, 5% service charge, and PKR currency.

---

## Step 2: Configure Environment Variables

In your project root, set your Supabase project credentials in `.env` (or via AI Studio Secrets):

```env
VITE_SUPABASE_URL="https://YOUR_PROJECT_ID.supabase.co"
VITE_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_ANON_KEY"
```

Find both values in **Supabase Dashboard → Project Settings → API**:
- **Project URL** → `VITE_SUPABASE_URL`
- **Project API Keys (`anon` `public`)** → `VITE_SUPABASE_ANON_KEY`

---

## Step 3: Owner Account Setup & Staff Management

1. Navigate to `/admin/login` in the app.
2. Click **"Owner Registration"** tab to register the restaurant owner account with email and password.
3. The database trigger automatically grants the very first registered user **Owner (`admin`)** role!
4. Subsequent staff members (Dining Captains, Kitchen Chefs) can be invited and assigned roles directly from the **Staff Roles** page (`/admin/staff`).

If you ever need to manually promote an existing email to Owner:
1. Open **`supabase/auth_admin_user.sql`**.
2. Replace `'owner@bamboobites.pk'` with your email.
3. Run it in the Supabase SQL Editor.

---

## Operational Architecture

| Table | Purpose | Realtime |
| :--- | :--- | :---: |
| `huts` | Open-air bamboo huts with status (`available`, `occupied_waiting`, `occupied_ordered`, `occupied_preparing`, `occupied_served`, `occupied_bill_pending`, `payment_pending`, `reserved`, `cleaning`) | ✅ |
| `tables` | Dining tables across Lawn, Terrace, and Family areas | ✅ |
| `categories` | Real menu categories with custom sort order and Urdu titles | ✅ |
| `products` | Real dishes with base price, spicy/veg flags, prep time, and storage images | ✅ |
| `product_variants` | Size / portion variants (e.g., Half Karahi, Full Karahi) | |
| `product_addons` | Customization add-ons (e.g., Roghani Naan, Extra Raita) | |
| `reservations` | Advance dining booking requests with party size and seating preference | ✅ |
| `orders` | Customer food orders with server-calculated totals, unguessable access tokens | ✅ |
| `order_items` | Immutable price and variant snapshots at the moment of order placement | |
| `order_events` | Complete audit trail (`placed` → `accepted` → `preparing` → `ready` → `served` → `completed`) | |
| `service_requests` | "Call Waiter" and "Request Bill" alerts from customer huts | ✅ |
| `payments` | Settlement logs (Cash, Card, EasyPaisa, JazzCash, Raast) | ✅ |
| `settings` | Restaurant brand name, Punjab PRA sales tax (16%), and service charge (5%) | |

Everything is configured for real restaurant management!

## Email Notifications (Reservations)

Deploy the Edge Function in `supabase/functions/send-reservation-email` and set `RESEND_API_KEY` in Supabase Edge Function secrets. Without it, reservation approval/rejection will still update status but email delivery will not be configured.
