# SIRINAPHA App Override

This file overrides `../MASTER.md` for the authenticated application and login.

## Product language
- Thai-first, map-first marine decision support; no marketing hero or dashboard.
- Light surfaces, large unframed map, compact sheets/panels.
- Mobile-first at 360×800; desktop uses a 320–380px side panel next to the map.

## Tokens
- Brand: `#1399B5`; brand strong: `#0B7897`; deep navy: `#0D3E53`; teal: `#00897F`.
- Ink: `#102735`; muted ink: `#526A78`; background: `#F4F7F8`; surface: `#FFFFFF`.
- Border: `#D7E2E6`; danger: `#B42318`; warning: `#B54708`; success: `#00897F`.
- Map sea: `#C7E9F4`; map land: `#E8E4D2`.
- Font: locally bundled variable `Noto Sans Thai` (100–900), with Thai system fallbacks. No remote font dependency.
- Spacing: 4/8/12/16/24/32px. Card radius 18px; controls 12px; sheet/dialog radius 22px.
- Touch target: minimum 44px. Body text: 16px; metadata: minimum 14px.

## Components
- Native semantic controls before custom widgets; native `<dialog>` for modal forms and confirmations.
- Buttons do not move layout on hover/press. State transitions 150–200ms.
- All focusable controls use a 3px visible focus ring.
- Status is always text/icon + color, never color only.
- Single scientific layer selector; four primary nav labels exactly: แผนที่ / จุดของฉัน / บันทึกจับปลา / โปรไฟล์.

## Motion and themes
- Default light theme, optional dark theme via semantic tokens.
- Honor `prefers-reduced-motion`; no essential animated-only state.

## Anti-patterns
- No glass-heavy surfaces, purple gradients, decorative phone frames, huge headlines, fake realtime/synced claims, unsupported safety colors, or tiny icon-only targets.
