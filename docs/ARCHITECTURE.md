# SIRINAPHA Frontend Architecture Decision

## Decision
Build a frontend-only React 19 + TypeScript + Vite application. Use MapLibre GL JS for one persistent interactive map, native IndexedDB for durable records, a custom service worker for the app shell, and deterministic local GeoJSON/fixture generation for marine layers. Avoid a router/state library until real URL/deep-link requirements exist.

## Boundaries
- `MarineDataService`: metadata and deterministic point/map samples, cancellable with `AbortSignal`.
- `LocalRepository`: IndexedDB records for spots, catches, packages, notifications and preferences.
- React owns transient UI/map context only.
- No production backend, auth, push, geofencing or server-sync claim.

## Offline demo
The basemap is a locally generated synthetic Gulf-of-Thailand geographic fixture rendered by MapLibre; no public tiles are bulk-cached. The service worker caches the versioned app shell. Offline packages store and verify bounded fixture manifests/data in IndexedDB. Browser storage remains evictable. Supported demonstration extent is documented in `docs/OFFLINE.md`.

## Ponytail decisions
Use native dialogs, form validation, geolocation, clipboard, Web Share/download APIs and IndexedDB before adding libraries. Dependencies are limited to React, MapLibre and Lucide. Non-trivial coordinate/fuel/direction logic has focused tests.
