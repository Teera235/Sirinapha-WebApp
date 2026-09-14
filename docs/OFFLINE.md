# Offline Demonstration Scope

## Supported
- App shell after one successful online load.
- Local logo, icons compiled into the bundle, MapLibre runtime and a synthetic basemap fixture.
- Saved spots, catch events, preferences, notifications and package manifests in IndexedDB.
- Package extent: 0.25° around a saved spot, capped by the demo coverage `[98.2E, 6.0N, 104.2E, 14.6N]`.
- Package layers: wind, wave, rain rate and surface current; fixture range 13–14 September 2026 (UTC storage, Bangkok display).

## Package readiness
A package moves from queued → downloading → ready only after its manifest and stored-byte record are written and read back from IndexedDB. Failed writes produce `failed`, never `ready`. Stored bytes in this bounded demo measure serialized fixture payload expectations rather than a remote tile archive.

## Not supported
- Public map-tile bulk caching, areas outside the synthetic fixture, future times outside the listed range, background sync, permanent storage guarantees, or server reconciliation.
- Browser storage can be evicted. Missing assets at read time must be treated as unavailable and the package recreated.

## Licensing
The geographic shapes are original coarse synthetic fixtures created for this demonstration. No third-party basemap tiles or agency datasets are bundled. MapLibre GL JS is used under its published open-source license; bundled brand SVGs were supplied with the project.
