# EventDesk Frontend

React + Vite client for the **EventDesk** event management and ticket booking platform.

## Scripts

- `npm run dev` — Start the Vite development server (`http://localhost:5173`)
- `npm run build` — Build the production bundle into `dist/`
- `npm run lint` — Run ESLint across the frontend source
- `npm run preview` — Preview the production build locally

## Backend Connection

The EventDesk API runs separately under `../backend` (default `http://localhost:3000`, CORS configured for `http://localhost:5173`).

## Workspace Structure

```text
frontend/
├── index.html
├── eslint.config.js
├── vite.config.js
├── public/
└── src/
    ├── App.jsx
    ├── index.css
    └── main.jsx
```
