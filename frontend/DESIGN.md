# EventDesk Design System (`Operate` Mode)

## Physical Scene & Color Strategy

- **Scene:** Daytime/indoor operational desk and mobile browser for browsing events, booking tickets, managing event capacity, and reviewing audit logs.
- **Strategy:** `Restrained` light palette — cool neutral ground with crisp white content surfaces, a single cool chrome layer for navigation/toolbars, and one decisive accent.

### Core Surfaces & Ink

| Role | Token | Value | Usage |
|---|---|---|---|
| Ground | `--bg` | `#F7F8FA` | App viewport background |
| Primary Surface | `--surface` | `#FFFFFF` | Cards, forms, dialogs, table panels |
| Secondary Chrome | `--surface-muted` | `#EEF0F4` | Top bar, filter strips, table headers, subtle pills |
| Hover Surface | `--surface-hover` | `#F1F4F8` | Interactive row/button hover fill |
| Hairline Border | `--border` | `#D8DEE6` | Default 1px card, input, and divider borders |
| Strong Border | `--border-strong` | `#B8C2CF` | Hover borders and emphasized dividers |
| Primary Ink | `--ink` | `#111827` | Headings, primary values, strong labels |
| Secondary Ink | `--ink-secondary` | `#475569` | Body text, descriptions, table cells |
| Muted Ink | `--ink-muted` | `#64748B` | Hints, timestamps, metadata captions |

### Primary Accent (Deep Cerulean)

| Role | Token | Value |
|---|---|---|
| Accent | `--accent` | `#0F52BA` |
| Accent Hover | `--accent-hover` | `#0B3F91` |
| Accent Active | `--accent-active` | `#092F6D` |
| Accent Soft Surface | `--accent-soft` | `#EBF2FC` |
| Accent Border | `--accent-border` | `#B8D0F5` |
| Accent On-Ink | `--accent-ink` | `#FFFFFF` |

### Status Semantics

- **Success (`PUBLISHED`, `CONFIRMED`, active):** text `#0F766E`, fill `#E6F4F1`, border `#99D5C9`
- **Neutral (`DRAFT`, inactive):** text `#475569`, fill `#F1F5F9`, border `#CBD5E1`
- **Warning (low stock, `EVENT_REMINDER`):** text `#B45309`, fill `#FFFBEB`, border `#FDE68A`
- **Danger (`CANCELLED`, `EVENT_CANCELLED`, destructive/error):** text `#B91C1C`, fill `#FEF2F2`, border `#FECACA`
- **Info (`COMPLETED`, `ORGANIZER`):** text `#1D4ED8`, fill `#EFF6FF`, border `#BFDBFE`

## Typography

- **Primary Family:** `--font-sans: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` (one workhorse family for headings, controls, labels, and body).
- **Monospace:** `--font-mono: ui-monospace, 'Cascadia Code', Consolas, monospace` — used strictly for entity IDs and JSON audit metadata.
- **Fixed `rem` Scale:** `0.75rem` (`xs`), `0.8125rem` (`sm`), `0.875rem` (`base`), `1rem` (`md`), `1.125rem` (`lg`), `1.375rem` (`xl`), `1.75rem` (`2xl`).
- **Tabular Numerals:** `.tabular` (`font-variant-numeric: tabular-nums`) on all prices, ticket counts, dates, and pagination controls.

## Elevation, Radii & Craft Rules

- **Elevation:** Standard cards and panels use a `1px solid var(--border)` border without wide drop shadows. Floating overlays (`Toast`, `ConfirmDialog`, popovers) use `--shadow-overlay`.
- **Radii:** `--radius-sm: 6px` (inputs, small buttons), `--radius-md: 8px` (standard buttons, alerts), `--radius-lg: 12px` (cards, dialogs), `--radius-pill: 9999px` (status badges).
- **Motion:** `150ms–200ms` with `cubic-bezier(0.16, 1, 0.3, 1)` for state changes; suppressed under `prefers-reduced-motion: reduce`.
- **Anti-slop Floor:** No left-side colored border bars on alerts or cards; no eyebrow kickers above headings; no nested cards; no emoji/unicode icons (`lucide-react` exclusively); every interactive primitive implements `default`, `hover`, `focus-visible`, `active`, `disabled`, `loading`, and `error` states.
