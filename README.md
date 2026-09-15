# SIRINAPHA WebApp

Thai-first, mobile-first marine decision map frontend. This repository is a **frontend demonstration using deterministic sample data**, not a production navigation, legal-zone, authentication or live-data system.

## Run

```bash
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). Choose **เข้าใช้งานโหมดตัวอย่าง**.

## Checks

```bash
npm run lint
npm test
npm run build
npm run preview
```

## Implemented demo flows
- One persistent MapLibre map with wind, wave, rain rate, surface current, tide, moon and synthetic-zone views.
- Forecast time and selected point shared when switching layers; cancellable point sampling and explicit missing/stale states.
- Decimal/DMS coordinate search and contextual browser geolocation.
- IndexedDB saved spots, separate catch events, coordinate snapshots, CSV/clipboard fallback and local outbox contract.
- Verified local offline-package records plus app-shell service worker caching.
- Fuel calculator, units/preferences, shared notification inbox and honest demo/auth states.
- Organized More hub with separate profile, settings, offline data, backup, guide and privacy screens.
- Locally bundled Noto Sans Thai variable font with refreshed light/dark coastal design tokens.

See [`docs/HANDOFF.md`](docs/HANDOFF.md) for the latest implementation notes, boundaries and recommended next work.

## Important limits
- All marine, astronomy, tide and zone content is deterministic sample data.
- The basemap is a locally generated synthetic geographic fixture, not suitable for navigation.
- Browser storage may be cleared or evicted.
- Backend auth, authoritative datasets, server sync, push/geofencing and support-ticket delivery remain external integrations.
