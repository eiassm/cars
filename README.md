# Palestine Auto Expo 2027

Website and interactive 3D floor plan for the expo at the Ramallah Sports Village parking yard, 2–5 June 2027.

- `/ar`, `/en` — event website (Arabic is the default; `/` redirects to `/ar`)
- `/ar/ev`, `/en/ev` — interactive 3D plan, EV & plug-in edition (three.js); `/[lang]/floor-plan` redirects here

No database yet: the visit registration form only shows a confirmation on the device.

## Develop

```bash
npm install
npm run dev
```

## Notes

- Venue geometry, booths and zones live in `src/lib/expo.ts` (metres, from the 1:250 site plan — approximate until the scan and CAD drawing arrive).
- Copy for both languages lives in `src/lib/i18n.ts`.
- The 3D scene is `src/components/venue/scene.ts`.
- The car model in `public/models/car.glb` is a placeholder: CarConcept © Darmstadt Graphics Group, CC BY 4.0 (Khronos glTF sample assets), simplified and meshopt-compressed.
- The day sky is derived from Poly Haven's "kloofendal_48d_partly_cloudy_puresky" (CC0). Exhibitor photos are from Unsplash.
- Exhibitor names in `EXHIBITORS` are placeholders until the confirmed list arrives.

## Registration, gift draw and passes

The public site is publicity-first: visitors register free, get a QR entry pass and enter the gift draw.
Booth details live in the unlisted dealer kit at `/ar/dealer-kit` (not linked, not indexed).

**Switch registration on (production):**

1. In a Supabase project, run `supabase/migrations/0001_palcars_registrations.sql` (SQL editor). Tables are prefixed `pcw_` and locked with RLS; only the server reads them.
2. In Vercel → Project → Settings → Environment Variables, add:
   - `SUPABASE_URL` — the project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — the service role key (server only, never in the browser)
   - `STAFF_PIN` — at least 6 characters, for the gate scanner and dashboard
3. Redeploy. Until these exist the forms show "Registration opens soon".

**Staff pages (not linked):** `/ar/scan` checks passes in at the gate (+2 draw entries); `/en/admin` shows registrations by day, channel, city, buying plans, interests and top referrers.

**Draw entries:** 1 for registering, +1 per friend who registers through the visitor's link (up to 10), +2 when the pass is scanned at the gate.

**Brands:** add each confirmed dealer, bank or partner to `src/lib/brands.ts` with its logo in `public/brands/`.

**Local testing:** `PALCARS_STORE=file STAFF_PIN=123456 npm run dev` stores registrations in `.data/palcars.json`.
