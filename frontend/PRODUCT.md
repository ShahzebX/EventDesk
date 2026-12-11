# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Attendees:** Discover published events, inspect live ticket availability, book up to 10 tickets per transaction, cancel bookings, and post verified-booker reviews.
- **Organizers:** Create draft events, configure pricing and ticket capacities, publish or cancel events, monitor bookings, and post 1-level replies to attendee reviews.
- **Administrators:** Manage users (roles, active status, soft deletion), oversee events and reviews, and inspect system audit logs.

## Product Purpose

EventDesk is an event management and ticket booking web application backed by an Express 5, PostgreSQL/Prisma 7, Redis/BullMQ, and Socket.IO API. It lets attendees discover events and book limited tickets safely under concurrency, while giving organizers and admins full lifecycle and moderation controls.

*Inferred UI scope:* The web client opens directly into the operational Events Catalog (`Operate` mode) so users can immediately browse events, authenticate, and test all backend workflows.

## Positioning

Real-time ticket inventory accuracy (`tickets:updated`) and atomic booking guarantees paired with role-based event lifecycle management (`DRAFT`, `PUBLISHED`, `CANCELLED`, `COMPLETED`), verified-attendee reviews, and live user notifications (`notification:new`).

## Operating Context

- Desktop and mobile browsers in typical indoor/daytime conditions (`http://localhost:5173` during development, proxied to the backend API at `http://localhost:3000`).
- All domain state, validation rules, and real-time events are owned by the existing backend under `../backend` (which remains untouched).

## Capabilities and Constraints

- **Authentication & Sessions:** Email/password registration (`ATTENDEE` or `ORGANIZER`), login, single-flight JWT refresh-token rotation (`POST /api/auth/refresh`), and logout revocation.
- **Events:** Public filtering (`category`, `tag`, `from`, `to`), sorting (`startsAt`, `ticketPriceCents`), pagination, organizer event studio (`DRAFT` -> `PUBLISHED` -> `CANCELLED`/`COMPLETED`), and soft delete.
- **Bookings:** Atomic booking (`1–10` tickets capped by live `availableTickets`), conflict (`409`) handling on sold-out/concurrent requests, user booking history, and cancellation with ticket restoration.
- **Reviews & Notifications:** Verified-booker reviews (`1–5` rating), 1-level organizer/admin replies, edit/delete controls, and filterable read/unread notification center with live Socket.IO updates.
- **Admin Controls:** Paginated user management (role changes, activation toggle, soft delete) and filterable audit log viewer (`actorId`, `action`, `entityType`, `entityId`, JSON metadata).
- **Constraint:** Frontend-only scope; backend code and API contracts are fixed and must not be modified.

## Brand Commitments

- Name: **EventDesk**
- Tone: Direct, clear, operational product copy; plain action verbs on controls and explicit recovery guidance on errors.

## Evidence on Hand

- Backend API contract and Prisma schema (`../backend/prisma/schema.prisma`, `../backend/src/*`, `../backend/README.md`).
- No client-supplied raster photography or brand logos; UI icons use `lucide-react`.

## Product Principles

1. **Inventory clarity first:** Live ticket counts, prices, and event statuses must always read unambiguously with tabular numerals.
2. **Earned familiarity:** Standard web-app navigation, accessible forms, and predictable feedback across all roles.
3. **Resilient concurrency & auth:** Handle `401` token rotation seamlessly and surface `409`/validation errors clearly inline.
4. **Role-appropriate focus:** Surface attendee, organizer, and admin capabilities cleanly based on the active user role without cluttering public browsing.

## Accessibility & Inclusion

- Keyboard-accessible controls with visible focus rings, proper `<label>` associations, `aria-invalid`/`aria-describedby` error wiring, native `<dialog>` confirmations, WCAG AA text contrast (`>= 4.5:1`), and `prefers-reduced-motion` support.
