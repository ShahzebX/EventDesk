# EventDesk Frontend

React 19 + Vite 8 client for the **EventDesk** event management and ticket booking platform.

## Scripts

- `npm run dev` — Start the Vite dev server on `http://localhost:5173` (proxies `/api` and `/socket.io` to `http://localhost:3000`)
- `npm run build` — Build the production bundle into `dist/`
- `npm run lint` — Run ESLint across `src/` and config files
- `npm run preview` — Preview the production build locally

## Environment Variables

Copy `.env.example` to `.env` if the backend runs on a separate origin in production:

- `VITE_API_URL` — Optional API origin (leave empty in local dev to use the Vite proxy)
- `VITE_SOCKET_URL` — Optional Socket.IO origin (leave empty in local dev to use the Vite proxy)
- `VITE_PROXY_TARGET` — Dev server proxy target (defaults to `http://localhost:3000`)

## Routes by Role

- **Public:** `/events`, `/events/:id`, `/login`, `/register`
- **Authenticated:** `/bookings`, `/bookings/:id`, `/notifications`, `/profile`
- **Organizer / Admin:** `/organizer/events`, `/organizer/events/new`, `/organizer/events/:id/edit`
- **Admin:** `/admin/users`, `/admin/audit-logs`

## Real-Time Socket.IO Events

- Joins `event:<id>` on event detail pages to receive live `tickets:updated` inventory counts (`{ eventId, availableTickets }`).
- Authenticates with `{ auth: { token } }` when signed in to receive live `notification:new` events and update the unread badge.
