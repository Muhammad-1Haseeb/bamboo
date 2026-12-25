# 🎋 Bamboo Bites — Hut Restaurant Ordering & Operations Web App

A production-grade restaurant ordering and operations web application designed for open-air, hut-style cabana dining in Pakistan. Built with **React 19, TypeScript, Vite, Tailwind CSS, Supabase (Postgres, Realtime, Storage, Auth)**, and Progressive Web App (PWA) standards for lightning-fast outdoor 4G mobile devices.

---

## 🌟 Key Features

### 1. Customer Hut Flow (Zero-Login QR Experience)
- **Table QR Entry (`/t/:tableCode`)**: Arrive at your cabana and scan the QR code to open that specific hut's live menu (e.g., Hut 1 Jasmine).
- **Pakistani Culinary Delights**: Authentic Chicken Shinwari Karahi, char-grilled Mutton Seekh Kababs, Dum Biryani handi, garlic naans, and mint lemonades with real photos, spice levels (0–3 🌶️), and vegetarian indicators.
- **Portion & Spice Customization**: Choose portion sizes (Half/Full 1kg), desi ghee preparation, extra ginger/green chillies, and special cooking notes.
- **Server-Side Calculated Ordering**: Order totals, Punjab Revenue Authority (PRA) 16% sales tax, and 5% hut service charge are calculated securely in the database (`place_order(...)` security definer function).
- **Real-Time Unguessable Token Tracker (`/order/:orderToken`)**:
  - Live progress stepper: `Placed` → `Accepted` → `Preparing` → `Ready` → `Served` (or `Rejected` / `Cancelled` with manager reason).
  - Updates in real-time via WebSockets without manual page refresh.
  - One-tap buttons: **"Call Waiter"**, **"Request Bill"**, and **"Add More Items"** (appends items to the same open order).
- **Live Hut Availability (`/availability`)**: Real-time status map across all garden gazebos (Free, Occupied, Reserved, Cleaning).
- **Dual Language**: Instant switch between English and Urdu (اردو) with native typography and RTL support.

### 2. Operations & Staff Flow
- **Live Kanban Orders Board (`/admin`)**:
  - Columns per status with live card timers and elapsed minutes.
  - Visual pulse and brass restaurant bell audio chime on incoming orders.
  - Role-enforced transitions: Waiters accept and serve; Kitchen chefs cook and mark ready.
  - Active Service Requests banner for instant waiter assistance and bill requests.
- **Hut & Standee Management (`/admin/huts`)**:
  - Create and edit dining huts with capacities and lawn location notes.
  - Generate and print crisp QR code standees ready for table placement (`window.print()`).
  - Live occupancy status with automatic updates from orders and manual override.
- **Menu & Recipe Management (`/admin/menu`)**:
  - Instant **Sold-Out** toggle to prevent ordering unavailable items.
  - Category organization, base prices (PKR), portion sizes, and option deltas.
  - Image upload with Supabase Storage integration.
- **Billing & Settlement (`/admin/bills`)**:
  - Itemized receipt view with provincial sales tax and service charges.
  - Settle payments via Cash, Card/POS, EasyPaisa, or JazzCash.
  - Print-friendly customer invoice receipt.
- **Analytics Dashboard (`/admin/dashboard`)**:
  - Gross sales (PKR), order volume, Average Order Value (AOV), and hut occupancy rate.
  - Top selling dishes ranking and hourly dining peak histogram.
  - One-click CSV export of sales reports.
- **Staff Access Control (`/admin/staff`)**:
  - Manage roles: Owner (Admin), Waiter (Dining Captain), Kitchen (Chef).
  - Deactivate/reactivate staff members.
- **Restaurant Configuration (`/admin/settings`)**:
  - Master kitchen ordering switch (pause/resume ordering).
  - Tax rates, service charges, currency (PKR), and operating hours.

---

## 🗄️ Database Architecture & Migration

The complete SQL migration is located at:
- `supabase/migration.sql` (or `supabase/migrations/20261220000000_bamboo_bites_schema.sql`)

### Tables Included
1. `profiles`: Linked to `auth.users`, enforces roles (`admin`, `waiter`, `kitchen`).
2. `tables`: Dining huts and cabanas with capacity, QR code slug, and status (`free`, `occupied`, `reserved`, `cleaning`).
3. `menu_categories`: Food and beverage categories with display order and Urdu labels.
4. `menu_items`: Dish catalog, base price (PKR), image URL, sold-out switch, spice level, and veg tag.
5. `item_options`: Portion sizes (Half/Full), extras (Desi Ghee), and price deltas.
6. `orders`: High-throughput order tracking with unguessable order token, server-calculated totals, and rejection reasons.
7. `order_items`: **Strict price snapshot** (name, unit price, quantity, options) so future menu edits never alter past receipts.
8. `order_events`: Immutable audit trail recording every state change with actor role and timestamp.
9. `payments`: Payment records with method (`cash`, `card`, `easypaisa_jazzcash`) and settlement status.
10. `service_requests`: Real-time waiter calls and bill requests.
11. `settings`: Restaurant configuration, tax rates (16% PRA), service charge (5%), and ordering switch.

### Key Postgres Security & Definer Functions
- `place_order(...)`: Validates hut existence, checks rate limits (max 3 orders/hut/minute), calculates prices and taxes server-side, and auto-occupies the table.
- `validate_order_status_transition()`: Database trigger preventing illegal status skipping or backwards movement.
- `audit_order_status_change()`: Automatically audits every status update into `order_events`.
- `get_order_by_token(p_token)`: Secure token-based access allowing customers without accounts to inspect only their own order.

---

## 🚀 Supabase Setup Instructions

### Step 1: Create Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Under **Project Settings → API**, copy your **Project URL** and **anon public key**.

### Step 2: Run the SQL Migration
1. In the Supabase Dashboard, open the **SQL Editor**.
2. Open `supabase/migration.sql` from this repository, paste the entire content, and click **Run**.
3. All tables, functions, triggers, RLS policies, seed huts, and authentic Pakistani menu items will be created immediately.

### Step 3: Configure Storage (Optional for Image Uploads)
1. Go to **Storage → Buckets**.
2. Verify or create a public bucket named `menu-images`.
3. Set public access so menu dish photos are reachable.

### Step 4: Configure Environment Variables
Copy `.env.example` to `.env.local` or set your secrets in your hosting environment:

```env
VITE_SUPABASE_URL="https://your-project-id.supabase.co"
VITE_SUPABASE_ANON_KEY="your-anon-public-key"
```

> **Note**: Bamboo Bites also includes an automatic local demo store with persistent state, so you can test all customer and admin flows immediately even before connecting your Supabase project!

---

## 👤 Creating the First Owner / Admin Account

1. In Supabase Dashboard, go to **Authentication → Users** and click **Add user → Create user** (e.g. `owner@bamboobites.pk`).
2. Copy the newly created `User UID`.
3. Go to **SQL Editor** and execute:

```sql
INSERT INTO public.profiles (id, full_name, role, is_active)
VALUES ('<PASTE-USER-UID-HERE>', 'Haseeb Mohsin', 'admin', true)
ON CONFLICT (id) DO UPDATE SET role = 'admin', is_active = true;
```

4. For dining room testing, you can also use the live role switcher in the Admin header to test the interface as **Owner (Admin)**, **Waiter / Captain**, or **Kitchen Chef**.

---

## 🛠️ Development & Deployment

### Run Locally
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the app.

### Run Logic Unit Tests
```bash
npx --yes tsx --test src/utils/calculations.test.ts src/utils/statusRules.test.ts
```

### Production Build
```bash
npm run build
```
The output is bundled into `dist/` ready to be served by any static host, CDN, or Node container.

---

## ⚠️ Known Limitations
1. **SMS Gateway for Customers**: Order tracking is conducted via real-time unguessable web link. Direct SMS OTP or SMS tracking alerts require connecting a local Pakistani SMS gateway (e.g., Jazz/Telenor Business SMS API or Twilio).
2. **Card Payment Terminal Handshake**: Card payments in the app mark the bill as settled via Card/POS; automated card terminal webhook integration (such as Meezan Bank / Bank Alfalah POS) depends on bank-provided hardware APIs.
3. **Hardware Printer Drivers**: Bill printing uses browser native `window.print()` formatted for thermal receipt rolls; specialized ESC/POS Bluetooth thermal printers can receive print commands via the Web Bluetooth API if desired.
