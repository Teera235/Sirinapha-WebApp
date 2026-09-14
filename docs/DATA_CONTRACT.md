# Proposed Backend Integration Contract

Status: proposal only; no endpoint below is claimed to exist.

## Read services
- Layer metadata and availability by coverage/time.
- Map samples by bounds/layer/valid time with cancellation support.
- Point sample by coordinate/layer/valid time returning explicit `data | no-data | error`.
- Zones by bounds/effective date; tide by station/date; moon by location/date.

## Record services
- Stable UUIDs from the client for saved spots, catches and outbox mutations.
- Idempotency key per mutation. Server acknowledgement must not change historical catch coordinate snapshots.
- Deleting a spot must retain catch events and their snapshots.

## Pending agreements
- Authentication providers and session model.
- Conflict policy, revision tokens, authorization/privacy, dataset provenance, retention and legal-zone verification.
- Offline manifest signing/versioning, storage quotas and authoritative provider terms.
- Push notification and geofencing capabilities.

Frontend models are in `src/types.ts`; `MarineDataService` behavior is represented by `src/marine.ts`, and IndexedDB/outbox behavior by `src/storage.ts`.
