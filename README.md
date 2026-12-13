# SHUU Camera Rentals — frontend prototype

Mobile-first demo of a Philippine camera-rental shop: animated scroll catalog, live
availability schedule with a booking flow, and an ops console for stock + booking state.
Everything runs client-side — no backend, no auth, no network calls.

## Stack

Vite 8 · React 19 · TypeScript (strict) · Tailwind CSS v4 (`@tailwindcss/vite`) ·
Framer Motion · Lucide React

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build into dist/
npx tsc --noEmit # typecheck only
```

## Demo flow

1. **Customer View → homepage.** Scroll the 1-by-1 gear showcase (parallax via
   `useScroll`/`useTransform`, disabled under `prefers-reduced-motion`).
2. **"Check Availability"** (or the navbar's *Quick Schedule*) → 30-day grid for that item.
   Cells read **Available** (emerald), **Low Stock** (amber), **Fully Booked** / **Serviced**
   (disabled). Tap a bookable day → booking modal.
3. **Booking modal.** Duration pills (1/2/3 days or custom return), live collision check
   across `[start..end]` that names the exact conflicting date, automatic pricing
   (rate × days + ₱300 same/next-day rush fee + refundable deposit), GCash/Maya QR
   placeholder, proof-of-payment + valid-ID pickers, and *Copy & Send Booking Summary to
   Messenger* (copies a one-line summary, opens `m.me/shuucamerarentals`).
   Submitting creates a `pending_payment` booking.
4. **Flip to Ops Dashboard** (floating pill). Four KPIs, per-item stock cards with
   `available/total`, a status-filtered Action Queue, and the ops-mode grid showing
   `booked/total` ratios plus status dots. Clicking any day opens the ops inspector:
   renter details, mock receipt badge, 1-click status transitions
   (`pending_payment → confirmed → ongoing → returned_pending_deposit → completed`, plus
   cancel) and a maintenance block/unblock toggle for that date.
5. **Reset Demo** in the switcher (or at the bottom of the ops console) re-seeds everything.

## Data

- All state persists to `localStorage` key `shuu_demo_v1` (`{ bookings, maintenance }`).
  The gear catalog is code, not stored — see `src/data/seedData.ts` (12 kits at the shop's
  published 2–5 day rates; product photos live in `public/gear/*.webp`).
- Seed bookings are generated **relative to today** (`isoOffset(n)`), so past/today/next-21-day
  coverage — including one deliberately fully-booked day and one low-stock day — is always correct.
- Types (`BookingStatus`, `GearItem`, `Booking`, `MaintenanceBlock`) live in
  `src/types/rental.ts`; availability math lives only in `src/context/RentalContext.tsx`.
- Inventory-consuming statuses: `pending_payment`, `confirmed`, `ongoing`.
  `returned_pending_deposit`, `completed` and `cancelled` free the unit.

## Structure

```
src/
  types/rental.ts              data contract
  data/seedData.ts             12-kit catalog + sample bookings
  context/RentalContext.tsx    CRUD, status transitions, maintenance, localStorage sync
  lib/format.ts                php()/date helpers
  lib/scrollLock.ts            refcounted + self-healing dialog scroll lock
  components/
    Navbar.tsx  DemoSwitcher.tsx  GearThumb.tsx
    ShuuPatternBackground.tsx  scroll-reactive SHUU wordmark wallpaper (homepage only)
    ScheduleGrid.tsx           shared 30-day grid (customer | ops modes)
    CustomerBookingModal.tsx   booking + payment handoff
    OpsActionModal.tsx         date inspector + status transitions
  pages/
    CustomerHome.tsx  CustomerSchedule.tsx  OpsDashboard.tsx
  App.tsx                      state-based view switching
public/gear/*.webp             studio product shots, 1400px wide (~40–200KB each)
```

Product photos are shipped locally in `public/gear/`, so the demo needs no network at runtime;
`GearThumb` still degrades to a green silhouette card if a file is ever missing.

## Deploy

Hosted on Vercel, connected to this GitHub repo — **push to `main` = production deploy**.

- Live: https://shuu-camera-rentals.vercel.app
- Framework preset: Vite (build `npm run build`, output `dist`)
- `vercel.json` rewrites every path to `/index.html` so client-side routes (e.g. `/ops`) resolve on
  a fresh build. Without it, deep links 404.
- Every push also produces a preview deployment; the production alias only re-points once a build
  reports **Ready**, so a failed build leaves the previous production deploy serving.

```bash
gh repo view --web          # repository
vercel ls                   # deployment history
vercel inspect <url> --logs # build logs for one deployment
```
