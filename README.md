<p align="center">
  <img src="docs/images/hero.png" alt="SIRINAPHA app: Thai first, mobile first marine decision map" width="100%">
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/react-19-222222?style=flat-square">
  <img alt="MapLibre GL" src="https://img.shields.io/badge/maplibre-gl-222222?style=flat-square">
  <img alt="Vite" src="https://img.shields.io/badge/vite-8-222222?style=flat-square">
  <img alt="Demo data" src="https://img.shields.io/badge/data-demo%20only-d9381e?style=flat-square">
</p>

<p align="center">
  <b>The map a fisher opens before leaving the pier: wind, waves, tide and the moon on one screen, in Thai.</b><br>
  Frontend demo for <a href="https://github.com/Teera235/SIRINAPHA">SIRINAPHA</a>. Runs on deterministic sample data.
</p>

---

## Why this exists

The SIRINAPHA backend produces scores and alerts. Fishers also need to look at the sea themselves: is the wind turning, when is high tide, how dark is tonight. Most marine apps are in English, built for desktop, and assume a strong connection at sea.

This app is the other way round. Thai first, designed for a 360 pixel phone screen, and usable offline once the data is saved.

## How it works

![One MapLibre map with shared layers, local storage and an offline service worker. Diagram by the author.](docs/images/architecture.png)

There is one persistent map. Switching from wind to waves to tide keeps the same forecast time and the same selected point, so a fisher can compare layers without losing their place. Saved spots, catch records and offline packages live in IndexedDB on the phone, and a service worker caches the app shell.

## Features

<p align="center">
  <img src="screenshots/mobile-map-360x800.png" alt="Mobile map view" width="28%">
  &nbsp;
  <img src="screenshots/desktop-map-1440x900.png" alt="Desktop map view" width="68%">
</p>

- **Marine layers.** Wind, wave, rain rate, surface current, tide, moon and zone views on one map, with a shared forecast time slider.
- **Point sampling.** Tap anywhere to read values, with explicit missing and stale states instead of silent zeros.
- **Coordinate search.** Decimal and degrees, minutes, seconds input, plus browser geolocation when allowed.
- **Saved spots and catch log.** Stored locally, exportable as CSV or to the clipboard, with an outbox ready for server sync.
- **Offline packages.** Verified local data packages and app shell caching.
- **Fuel calculator.** Distance and speed in nautical miles and knots, converted for planning a trip.
- **Light and dark coastal themes** with a bundled Noto Sans Thai variable font.

## Quickstart

```bash
npm install
npm run dev        # open the printed URL, then choose "เข้าใช้งานโหมดตัวอย่าง"
```

Checks:

```bash
npm run lint
npm test
npm run build && npm run preview
```

## Repository layout

```
src/
  App.tsx            screens and navigation
  MarineMap.tsx      the single MapLibre map and layers
  WindyMap.tsx       wind field view
  marine.ts          sample marine service, layer definitions
  lib.ts             fuel, coordinate parsing, distance, CSV helpers
  storage.ts         IndexedDB repository
public/sw.js         service worker
docs/                ARCHITECTURE, DATA_CONTRACT, OFFLINE, HANDOFF
screenshots/         desktop, tablet and mobile captures
```

## Limitations and next steps

- All marine, astronomy, tide and zone content is deterministic sample data. **Do not use it for navigation.**
- The basemap is a generated fixture, not a real chart.
- Browser storage can be cleared by the system.
- Authentication, live datasets, server sync, push notifications and geofencing are external integrations still to connect. See [`docs/HANDOFF.md`](docs/HANDOFF.md).

## Credits

Designed and built by Teerathap Yaisungnoen for the SIRINAPHA project.

## License

© 2026 SIRINAPHA project.
