# Testing Guide

Playwright is installed. Run automated smoke tests:

```bash
npx playwright test
```

Run with the browser visible:

```bash
npx playwright test --headed
```

Open the HTML report after a run:

```bash
npx playwright show-report
```

Run only one file:

```bash
npx playwright test tests/smoke.spec.ts
```

UI mode for debugging:

```bash
npx playwright test --ui
```

## Before testing

1. Make sure `.env` has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Make sure Supabase migration and patches are applied (see `SUPABASE_SETUP.md`).
3. Start the app: `npm run dev` (or use the Netlify preview URL).
4. Open `http://localhost:3000`.

## Customer flow checklist

- [ ] Home page loads, navbar shows the saved restaurant name.
- [ ] Footer shows saved name, opening/closing time, address, phone.
- [ ] Huts and tables both show in the hut availability list.
- [ ] Open a hut/table via `/t/<code>`; menu loads.
- [ ] Add items to cart; cart shows hut/table label (not `undefined`).
- [ ] Cart totals use saved tax (0%) and service charge (0%); tax lines hidden when zero.
- [ ] When kitchen ordering is off, a "Kitchen is currently not accepting new orders" banner shows and checkout is blocked.
- [ ] Place an order; receive a tracking key.
- [ ] Track order at `/track` using the tracking key.
- [ ] Track order using order number + phone fallback.
- [ ] Order status updates live (accepted -> preparing -> ready -> served).
- [ ] Request bill notifies the live orders board.
- [ ] Call waiter creates a service request.
- [ ] Make a reservation.

## Admin flow checklist

- [ ] Log in as admin.
- [ ] Dashboard shows progress charts.
- [ ] Hut Management: create hut; it appears on customer side.
- [ ] Change hut status; status persists after reload.
- [ ] Table Management works the same.
- [ ] Menu Management: add/edit item; shows on customer menu.
- [ ] Orders: mark paid does not skip accepted/preparing/ready/served.
- [ ] Live Orders Board: warm theme, 4 columns + delivered rail, cards animate.
- [ ] Reservations: approve/decline works.
- [ ] Settings: change name, phone, address, tax 0, service charge 0, currency PKR, opening 9:00 AM, closing 04:00 PM, kitchen switch; reload customer side and confirm changes show.
- [ ] Kitchen toggle persists across admin reload.
- [ ] Staff Management: create staff account with email; role assigned.
- [ ] Bills: show hut number/name for hut orders; tax lines hidden when zero.

## Deployment checklist (Netlify)

- [ ] Env vars set raw (no quotes) for All contexts.
- [ ] Redeploy with cache cleared.
- [ ] `https://<site>/t/hut-1` returns the app (not 404).
- [ ] QR codes regenerated from the deployed admin panel.
- [ ] Supabase Site URL set to Netlify URL; redirect URLs added.

## What to report back

For each failure, note:
- The page/URL.
- The exact error message.
- Whether it happens on phone, desktop, or both.
- Console errors (F12 -> Console).

We will fix based on what you report.
