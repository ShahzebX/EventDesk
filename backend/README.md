# EventDesk Backend

Backend API for **EventDesk**, an event management and ticket booking platform built with Node.js (ESM), Express 5, PostgreSQL, Prisma 7, Redis, BullMQ, and Socket.IO.

## Tech Stack
- **Runtime & Framework:** Node.js (ESM), Express 5
- **Database & ORM:** PostgreSQL, Prisma 7 (`@prisma/adapter-pg`, `pg`)
- **Auth & Validation:** JWT (`jsonwebtoken`), `bcrypt`, `zod`
- **Background Jobs:** Redis (`ioredis`), BullMQ
- **Real-Time:** Socket.IO

## Project Structure

```text
backend/
├── prisma/
│   └── schema.prisma
├── prisma.config.ts
├── ERD.md
└── src/
    ├── app.js
    ├── server.js
    ├── audit/          # Audit logging helper & Admin audit logs API
    ├── auth/           # Registration, login, JWT refresh & logout
    ├── bookings/       # Concurrency-safe booking & cancellation
    ├── config/         # Env, Prisma singleton, Redis connection
    ├── events/         # Event CRUD, publish/cancel, filtering & pagination
    ├── jobs/           # BullMQ queues, scheduled jobs & workers
    ├── middleware/     # Auth/RBAC & centralized error handling
    ├── notifications/  # Notifications API & BullMQ dispatcher
    ├── reviews/        # Verified attendee reviews & 1-level replies
    ├── sockets/        # Socket.IO auth, rooms & live broadcasts
    ├── users/          # Profile management & Admin user controls
    └── utils/          # Shared Zod validation helper
```

## Prerequisites & Setup

1. **Install dependencies:**
   ```powershell
   npm install
   ```

2. **Start PostgreSQL and Redis (Docker):**
   ```powershell
   docker run -d --name eventdesk-pg -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=eventdesk -p 5432:5432 postgres:16-alpine
   docker run -d --name eventdesk-redis -p 6379:6379 redis:7-alpine
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values:
   - `PORT` (default `3000`)
   - `DATABASE_URL`
   - `JWT_ACCESS_SECRET`
   - `JWT_REFRESH_SECRET`
   - `CLIENT_URL` (default `http://localhost:5173`)
   - `REDIS_URL` (default `redis://127.0.0.1:6379`)
   - `REMINDER_LEAD_HOURS` (default `24`)

4. **Run database migrations and generate Prisma Client:**
   ```powershell
   npx prisma migrate dev --name init
   npx prisma generate
   ```

## Running the Server

- **Development:** `npm run dev`
- **Production:** `npm start`

## API Endpoints

| Module | Method & Path | Access | Description |
| --- | --- | --- | --- |
| Health | `GET /health` | Public | Server health check |
| Auth | `POST /api/auth/register` | Public | Register (`ATTENDEE` or `ORGANIZER`) |
| Auth | `POST /api/auth/login` | Public | Log in & receive tokens |
| Auth | `POST /api/auth/refresh` | Public | Rotate refresh token |
| Auth | `POST /api/auth/logout` | Public | Revoke refresh token |
| Users | `GET /api/users/me` | Authenticated | Get own profile |
| Users | `PATCH /api/users/me` | Authenticated | Update own name/email |
| Users | `PATCH /api/users/me/password` | Authenticated | Change own password |
| Users | `GET /api/users` | Admin | List active users (paginated) |
| Users | `PATCH /api/users/:id/role` | Admin | Change a user's role |
| Users | `PATCH /api/users/:id/status` | Admin | Activate or deactivate a user |
| Users | `DELETE /api/users/:id` | Admin | Soft-delete a user |
| Events | `GET /api/events` | Public | List published events (filter, sort, paginate) |
| Events | `GET /api/events/mine` | Organizer / Admin | List own events (all statuses) |
| Events | `GET /api/events/:id` | Public / Owner | View published event (or own draft) |
| Events | `POST /api/events` | Organizer / Admin | Create draft event |
| Events | `PATCH /api/events/:id` | Owner / Admin | Update event details & ticket total |
| Events | `PATCH /api/events/:id/publish` | Owner / Admin | Publish a draft event |
| Events | `PATCH /api/events/:id/cancel` | Owner / Admin | Cancel event & notify attendees |
| Events | `DELETE /api/events/:id` | Owner / Admin | Soft-delete event |
| Bookings | `POST /api/bookings` | Authenticated | Book tickets atomically |
| Bookings | `GET /api/bookings/me` | Authenticated | List own bookings (paginated) |
| Bookings | `GET /api/bookings/:id` | Owner / Admin | Get single booking |
| Bookings | `PATCH /api/bookings/:id/cancel` | Owner / Admin | Cancel booking & restore tickets |
| Reviews | `GET /api/reviews/event/:eventId` | Public | List event reviews & replies |
| Reviews | `POST /api/reviews` | Confirmed Booker | Create review (`1–5` rating) |
| Reviews | `POST /api/reviews/:id/reply` | Event Organizer / Admin | Reply to a review (1 level max) |
| Reviews | `PATCH /api/reviews/:id` | Owner / Admin | Edit review or reply |
| Reviews | `DELETE /api/reviews/:id` | Owner / Admin | Soft-delete review or reply |
| Notifications | `GET /api/notifications` | Authenticated | List own notifications (filter by `type`, `isRead`) |
| Notifications | `PATCH /api/notifications/:id` | Authenticated | Mark notification read or unread |
| Audit Logs | `GET /api/audit-logs` | Admin | List audit logs (paginated & filterable) |

## Real-Time (Socket.IO) & Background Jobs (BullMQ)

- **Socket.IO:**
  - **Handshake auth:** Pass `{ auth: { token: accessToken } }` on connect (guests without a token may still watch event rooms).
  - **Rooms:** `user:<id>` (joined automatically when authenticated) and `event:<id>` (via `event:join` / `event:leave`).
  - **Server events:** `tickets:updated` (`{ eventId, availableTickets }`) and `notification:new` (notification record).
- **BullMQ Queues & Schedules:**
  - `notifications` queue: processes `booking-confirmed`, `event-cancelled`, and `send-notifications` jobs asynchronously.
  - `events-maintenance` queue: runs `send-event-reminders` every 15 minutes (`*/15 * * * *`) and `complete-past-events` every 5 minutes (`*/5 * * * *`).

## Database Diagram

See [ERD.md](./ERD.md) for the entity relationship diagram.
