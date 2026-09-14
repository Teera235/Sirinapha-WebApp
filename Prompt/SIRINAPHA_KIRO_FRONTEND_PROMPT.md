# Sirinapha Frontend — Master Implementation Prompt

ใช้ไฟล์นี้เป็นคำสั่งหลักให้ Kiro พร้อมแนบภาพ frontend concept และโลโก้เดิม ภาพใช้กำหนดภาษาภาพ ส่วนพฤติกรรมให้ยึดเอกสารนี้ หากข้อความ ตัวเลข หรือจำนวนเมนูในภาพผิดจากสเปก ให้ยึดสเปก ไม่ทำตามข้อผิดพลาดของภาพ

## 1. Your assignment

Act as a senior frontend engineer and product designer. Build Sirinapha, a Thai-first, mobile-first marine decision map for commercial fishing vessels. Deliver a working frontend with real map interaction, deterministic mock marine data, local persistence, and a bounded offline demonstration. The backend and data pipelines belong to another team. Do not create a production backend, invent live data integrations, or claim production authentication is complete.

Implement the entire frontend scope below incrementally. Do not stop after a plan, a static screen gallery, or a single attractive homepage. Inspect the repository first; preserve existing work. Record assumptions and continue with conservative choices unless an actual blocker requires input. Do not deploy publicly without authorization.

## 2. Product and scope

- Product: Marine Decision Map, data-first, map-first, decision support.
- Audience: Thai commercial fishing crews using phones before departure and at sea.
- Primary tasks: inspect conditions by location/time, understand zone restrictions, remember productive locations, record catches, revisit coordinates, estimate fuel, and retain selected data offline.
- Build a responsive web application. Reuse the existing frontend framework, package manager, routing, UI conventions and map engine when suitable.
- If the repository is empty, use React + TypeScript with Vite as a conservative frontend-only default. This is a project choice, not a claim that a particular stack is mandatory for Kiro.
- Use an established interactive map engine, preferably existing MapLibre GL JS integration if present. Verify current official documentation and provider terms before installing dependencies or selecting map tile sources.
- No dashboard-first home, chatbot, FSI score, automatic fishing recommendation, guaranteed safety, or production routing/navigation.
- SST, Chl-a, turbidity, bathymetry, bottom current and seabed substrate are future extensions. Keep the model extensible but do not add dead controls for them in this delivery.
- Login UI includes email, LINE and Facebook. Existing functional providers may be reused. Otherwise show truthful unavailable-provider states and a clearly labeled demo entry; never collect or persist real passwords in a mock flow.
- Authenticated users and explicit demo entry land directly on the map. Public visitors may see login first.

## 3. Visual direction

Use the supplied logo asset faithfully. Do not redraw it if the asset is available. Reference board is a style guide, not an image to embed as the application's interface.

- White/light surfaces, brand blue approximately #349FD6, cyan accents, high-contrast charcoal text, light neutral borders. Use orange/red for meaningful statuses.
- Thai font with clear numerals, e.g. a locally bundled properly licensed Sarabun or existing Thai font; do not require online fonts for offline rendering.
- Map is the primary usable surface. No marketing hero, ocean photograph behind controls, decorative phone frames, huge headline or oversized cards inside the app.
- Four primary navigation labels exactly: แผนที่, จุดของฉัน, บันทึกจับปลา, โปรไฟล์.
- Use existing icons or an established icon set. Icon-only controls need accessible labels and tooltips where appropriate.
- Minimum touch target 44 CSS px. Main UI text should generally be 14–16 px or larger; avoid tiny metadata. Allow text scaling and wrapping.
- Spacing scale 4/8/12/16/24/32. Ordinary cards radius 8 px; sheet corners may use a larger consistent radius.
- Mobile map controls respect browser safe areas, virtual keyboard, bottom navigation, timeline and sheet height. Do not overlap them.
- Desktop uses the same product, with sidebar/detail panel instead of stretching a phone mockup. Keep map unframed and large.
- Do not communicate state only through color. Use text, symbols or hatching too. Honor reduced motion and keyboard navigation.

## 4. Information architecture

| Area | Views |
| --- | --- |
| Entry | Login, demo entry, contextual GPS permission |
| Map | Home, single-value selector, wind, waves, rain, surface current, tide, moon, zones, point detail |
| My spots | List, search/filter, add/edit, spot detail, catch history, offline packages |
| Catch log | History, add/edit catch event, species/quantity entries |
| Profile | Account, vessel, fuel estimate, units, notification preferences, offline management, support |
| Notifications | One shared inbox reached through map bell or profile |

The reference board's 18 frames are representative states, not 18 independent map instances. Build forms, empty/error states and subviews even when not pictured.

## 5. Map behavior and shared state

Maintain one shared map context: center, zoom, bearing, selected coordinate, selected data view and selected forecast timestamp. Return navigation and view changes preserve that context. Do not recreate the map for every variable switch.

1. Default marine demo viewport: Gulf of Thailand near 12.65 N, 100.85 E. Do not pretend this is the user's location.
2. Top area: coordinate search, current data selector, notification bell. Right-side tools: locate, zoom as appropriate.
3. Bottom area: units/legend, time control, collapsed point summary, primary navigation. Expanded sheets must leave an obvious close/back affordance.
4. GPS: show a short explanation on first location use, then request browser permission. Support granted, denied, unavailable, timeout and low-accuracy states. Denial does not block manual map use. Do not repeatedly prompt.
5. Search accepts decimal lat/lon and degrees-minutes-seconds through a tested parser or clear validated implementation. Label latitude and longitude explicitly; reject out-of-range values. Display WGS84 coordinates; GeoJSON order is longitude then latitude.
6. Tap map to select a point. Long press or an explicit point-detail action can start saving. Provide a non-gesture alternative.
7. Selecting a variable replaces the primary data visualization, its units and its legend. The selector uses single selection with a selected indicator, not multiple on/off switches.
8. Preserve time on switching variables. If the new variable has no data at that timestamp, show no-data and an explicit action to choose a supported time. Never silently substitute an older value.
9. Cancel or ignore stale asynchronous responses after rapid variable/time changes. A previous request must not overwrite the active view.
10. Basemap and data load independently. A marine-data error must not blank the entire application.
11. Point detail contains only relevant selected-variable details initially, with source, units, valid time and update time accessible; do not cram all variables into the collapsed sheet.
12. Thin important zone boundaries may remain as context over weather views. No second colored scientific field over the first. Full zone inspection uses the zone view.

## 6. Data views and time semantics

- Wind: speed with explicit unit and direction convention. Canonical mock wind direction is meteorological FROM degrees clockwise from true north. If drawing flow arrows, convert to the direction of travel and label the convention in details.
- Wave: significant wave height in metres; optional period seconds and direction only when supplied and documented.
- Rain: choose one explicit variable for this prototype: precipitation rate mm/h. Do not substitute probability or accumulation without changing label, units and time interval.
- Surface current: speed in m/s, direction TOWARD degrees clockwise from true north. Label depth/surface meaning; do not call it bottom current.
- Tide: station/point selection, hourly curve, highs/lows if available, distance from selected location and vertical datum. Fixture datum may be labeled demo datum; do not infer a precise value at arbitrary coordinates from a distant station.
- Moon: date/location, phase, illumination percentage, rise/set and sunrise/sunset. Use typed fixture data or a verified calculation library, with missing-event handling. Illumination is not a measurement of light at the sea surface. No heatmap required.
- Zones: synthetic polygons for frontend development, visibly labeled as examples, with effective dates and conditions. No unsupported green safe-area declaration.
- Forecast views use the hourly timeline. Moon uses date controls; tide uses station/date and selected-hour marker; zones use an explicit effective-date context. Hide irrelevant controls rather than leaving inert ones.
- Store timestamps as ISO 8601 UTC; display Asia/Bangkok with clear timezone. Separate model run/updated time, valid time, retrieval time and download time.
- No-data is not zero. A stale timestamp is not a fresh observation. Offline is a connectivity/cache state, independent from scientific validity.
- Every mock marine view displays ข้อมูลตัวอย่าง. Use deterministic values that vary by coordinate/time, with chart, map color, legend and point readings derived from the same fixture model.
- Seed deterministic fixtures, including missing-data, stale-data and request-error examples. Do not randomize values every render or fabricate real agency attribution.

## 7. Saved spots and catch records

SavedSpot stores id, name, latitude, longitude, tags, notes, createdAt, updatedAt and local sync status. Name required; other annotations optional. Locations are private by default. Use UUIDs or equivalent stable IDs.

- Save from GPS, map selection or coordinate input. Preview coordinate before confirming.
- List supports search by name/tag, empty state, edit, delete confirmation and open on map.
- Detail shows coordinate, notes, catch history and actions ดูบนแผนที่, คัดลอกพิกัด, บันทึกการจับ, ดาวน์โหลดบริเวณนี้.
- One saved spot has many catch events. Saving a spot does not require a catch event.
- CatchEvent stores id, optional spotId, coordinate snapshot, occurredAt, optional vesselId/tripId, gear, notes and species entries. Each entry has species name, non-negative quantity and unit.
- Support kg and count as distinct quantity types. Do not sum count with mass or convert fish count to kg without a supplied conversion. A zero-catch event is valid.
- Save a coordinate snapshot so editing or deleting a spot cannot silently relocate historical catches. Deleting a spot retains catch history with an orphaned reference and readable snapshot.
- Forms support validation, cancel without saving, edit and undo or confirmed deletion. Persist after reload using IndexedDB or the existing durable local store.
- Export a point as CSV with separate lat/lon columns; properly escape text. Clipboard failure has an accessible manual-copy fallback.
- Local changes may be labeled stored on this device/pending server integration. Never show Synced when no server exists.

## 8. Offline: working bounded demonstration

Implement app-shell caching plus durable local fixtures, saved spots and catch records. A package is an area around a spot, not just its point coordinate.

Package selection: bounding box or radius, available data views, available forecast range, detail level and size estimate. Display coverage and time limits before download. Use a conservative documented demo size limit, e.g. 50 MB, subject to available device storage.

Package states: queued, downloading, paused, failed, partial, ready, deleting. Coverage validity and data freshness are separate fields, not a single mutually exclusive status. Mark ready only after required assets and data are actually stored and verified.

- Use a small bundled/licensed basemap excerpt or locally generated synthetic geographic fixture for offline demonstration. Document attribution and limits. Never bulk-cache a public map endpoint without permission.
- App shell, required fonts/icons, basemap excerpt and selected fixture values must survive closing/reopening the app without network inside the supported demo extent.
- Outside coverage or cached time range, show unavailable. Do not quietly fetch the network or stretch cached geography to fill missing areas.
- Show actual stored bytes where measurable; distinguish estimates from final size.
- Handle quota exceeded, interruption, partial failure, retry, cancellation and delete. Resume from confirmed chunks when feasible; otherwise explicitly restart.
- Existing spot/catch changes persist offline. Define an outbox contract for future sync with stable mutation IDs; no fake server synchronization. Document conflict handling as pending backend agreement.
- State clearly that browser storage can be cleared/evicted and handle missing cached assets at read time. Do not promise permanent offline availability.

## 9. Vessel, fuel and units

Vessel fields: id, name, cruising speed, fuel burn rate L/h, optional tank capacity L and default reserve percent. Fuel estimate is a separate trip form.

Trip inputs: distance, one-way/round-trip interpretation, cruising speed, fishing engine hours, fuel price THB/L and reserve percent. A round-trip toggle doubles only a distance explicitly entered as one-way; never double a total distance.

Calculate using canonical units:

travelHours = totalDistanceNm / speedKn
baseFuelLitres = travelHours * transitBurnLph + fishingHours * fishingBurnLph
reserveLitres = baseFuelLitres * reservePercent / 100
totalFuelLitres = baseFuelLitres + reserveLitres
estimatedCostTHB = totalFuelLitres * priceTHBPerLitre

Default fishing burn to vessel burn only with a visible editable assumption. Validate positive speed, non-negative distance/hours/rates, finite numbers and optional tank-capacity exceedance.

Use 1 NM = 1.852 km; 1 kn = 1.852 km/h. Switching display units preserves the underlying physical value and avoids cumulative rounding. Distance between coordinates is a straight-line/geodesic estimate, not a navigable route.

Verification fixture: 24 NM total, 8 kn, transit and fishing burn 12 L/h, fishing 2 h, reserve 10%, price 32 THB/L => 3 h transit, 60 L base, 6 L reserve, 66 L total, THB 2,112.

## 10. Notifications and profile

One notification store/inbox shared by map bell and profile. Read/unread state persists. Clicking a message opens its actual related spot, zone, package or setting. Handle a deleted destination gracefully.

Separate current-position messages from the selected map point and forecast date. Forecast slider movement must not manufacture a live vessel alarm. Browser background geofencing/push is not claimed in this frontend-only scope. Demo events are labeled as samples.

Profile includes account/demo status, vessel list, fuel calculator, units, notification preferences, offline packages and help. Support provides truthful local help content and only verified contact links; do not invent phone numbers or a fake sent-ticket confirmation.

## 11. Frontend data boundary

Define TypeScript models and a service/repository interface before wiring UI. Keep mock implementations behind the same boundary intended for API integration. Do not hardcode fixture objects throughout components. Do not invent backend endpoints as confirmed facts; any proposed endpoints are documented proposals.

Minimum models:

LayerMetadata: id, category, displayName, sourceName, isMock, unit, updatedAt, availableTimes, timeStep, resolutionValue, resolutionUnit, coverage, qualityFlag, directionConvention, depth, verticalDatum as relevant.

PointSample: coordinate, layerId, value nullable, validAt, updatedAt, sourceName, qualityFlag, unit, optional direction/period/depth. Return typed no-data/error states.

ZoneFeature: id, geometry Polygon/MultiPolygon, name, category, effectiveFrom, effectiveTo, timezone, vesselConditions, gearConditions, restrictionText, sourceReference, verifiedAt, isMock.

OfflinePackage: id, name, boundingBox, spotId optional, layerIds, timeRange, version, assetManifest, estimatedBytes, storedBytes, downloadedAt, state, lastError, per-layer metadata.

SavedSpot, CatchEvent, Vessel, FuelEstimate, Notification, UserPreferences and OutboxMutation follow the behavior above.

Interfaces should cover metadata lookup, map data by bounds/time, sample at point, zones by bounds/date, tide by station/date, moon by location/date, and local record/package management. Use cancellation and explicit error results.

Keep UI state, remote/query state and persistent local data responsibilities clear. Avoid adding state libraries or generic abstractions without a concrete need.

## 12. Delivery sequence

Phase A: Inspect repo, assets and constraints; write a short architecture decision and task list. Set up shared theme, app shell and test/build scripts. Continue implementation without a routine approval pause.

Phase B: Complete map -> choose wind -> move time -> select point -> save spot. Use a real interactive map with deterministic fixture overlays and local persistence. Verify this path before adding more views.

Phase C: Complete wave/rain/current/tide/moon/zones, metadata, selector and supported/missing-time states. Verify shared map state and data consistency.

Phase D: Complete saved-spot management, catch history/forms and exports. Verify reload persistence and safe relationships.

Phase E: Complete offline package flow with real local assets and reopen-without-network demonstration. Document exact supported extent/data and any blocked provider capability.

Phase F: Complete vessel/fuel, settings, shared inbox and honest auth/demo entry. Add loading, empty, error and denied-permission states throughout.

Phase G: Review mobile/desktop screenshots, fix clipping and interaction failures, run focused tests/build, and provide a working local URL with concise handoff. Do not stop after screenshots if the underlying interactions are incomplete.

Maintain a task checklist as work proceeds. Report completed behavior, actual checks and remaining limitations. Keep backend integration gaps visible, but do not let absent backend credentials block the authorized demo frontend.

## 13. Acceptance tests

1. Login/demo entry reaches map, not a dashboard; provider cancellation does not crash or imply success.
2. GPS denied leaves manual coordinate search and map navigation usable.
3. Wind -> wave preserves center, zoom, selected point and timestamp; only one primary scientific overlay remains.
4. Rapid time changes cannot leave an older response displayed as current.
5. Missing samples show no-data, not zero; legend, chart and point value agree on units and time.
6. Wind FROM and current TOWARD conventions render correctly for known north/east fixtures.
7. Tide station distance/datum and moon date/location are visible; unsupported data has an honest state.
8. A saved point survives reload, opens at its coordinate and supports clipboard/CSV fallback.
9. Two catch events at one spot remain separate. Editing/deleting the spot does not corrupt historical coordinates. kg and counts are not combined.
10. Offline package becomes ready only after storage succeeds. Reopen with network disabled inside its extent, view cached map/data and create a catch record. Outside extent/time shows unavailable.
11. Quota/partial-download failure does not show ready; deleting a package does not delete personal catch records.
12. Fuel fixture produces 66 L and THB 2,112; NM/km switches preserve the result; zero speed is rejected.
13. Map bell and profile open the same inbox; read state matches; changing forecast time does not create a current-location alarm.
14. Check 360x800, 390x844, 768x1024 and 1440x900. No control overlap or horizontal page overflow; keyboard-open forms remain usable.
15. Keyboard navigation, focus return after dialogs, readable contrast and accessible names work for principal flows.
16. Typecheck/build pass; meaningful unit tests cover conversions/fuel/directions and integration or browser tests cover principal flows. No unresolved runtime errors. If a test cannot run, explain why instead of claiming it passed.

## 14. Handoff requirements

Deliver source, setup/run instructions, dependency lockfile, environment-variable example without secrets, data-contract proposal, fixture descriptions, offline scope and licensing notes, test results, mobile/desktop screenshots and backend integration checklist.

Report separately: implemented and verified; implemented but unverified; mock/demo-only; blocked by external service. Never call the entire product production-ready solely because the frontend build succeeds.

Start now by inspecting the repository and supplied visual assets, then execute the phases above. Treat this as an implementation request, not a request for another proposal.
