# ScrapMate AI

ScrapMate AI helps people identify common recyclable materials, inspect an indicative sample price dataset, and prepare a scrap sale request. It is an assignment demo: prices are not live quotes, and a submitted request does not confirm a buyer or pickup.

## Requirements

- Node.js 22.6 or later (Node 24 is recommended)
- npm
- A Neon PostgreSQL database
- A Groq API key

## Run locally

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` and `GROQ_API_KEY`. `GROQ_MODEL` and `GROQ_VISION_MODEL` are optional; both default to `qwen/qwen3.8-27b`. To enable `/admin`, also set non-empty `ADMIN_DASHBOARD_PASSWORD` and `ADMIN_SESSION_SECRET` values. A randomly generated session secret is recommended.
3. Generate Prisma Client: `npm run db:generate`.
4. Create or update the tables: `npx prisma db push`.
5. Check the material CSV without writing to the database: `npm run db:seed:check`.
6. Import or refresh the material snapshot: `npm run db:seed`.
7. Start the site: `npm run dev`, then open `http://localhost:3000`.

Keep `.env` private. The seed command upserts the CSV rows in Neon using the material name and trade name.

## Pages and API

- `/` — introduction and featured materials. Featured values come from the same Neon rows used by the catalogue and chat.
- `/materials` — searchable, filterable catalogue with source and sample-price context.
- `/chat` — material questions, dataset-backed sample estimates, general recycling answers, selling guidance, photo-based material identification, and saved conversations in the current browser. Photo bytes are sent to Groq for the current request and excluded from saved chat history.
- `/sell` — consent-based request form for a material, quantity, city, and contact number. The form records a demo request; it does not match a buyer.
- `/admin` — private inbox for the latest 100 seller requests. Admins can track status and save internal follow-up notes; sellers do not need accounts and cannot see notes.
- `GET /api/materials` — material catalogue data.
- `POST /api/chat` — intent extraction and dataset-backed estimates.
- `POST /api/leads` — validates consent and lead details, then stores the request in Neon.
- `POST /api/admin/login`, `GET /api/admin/leads`, `PATCH /api/admin/leads/[id]`, `POST /api/admin/logout` — signed admin session and protected lead management.

## Checks

```sh
npm run lint
npm test
npm run build
```

The automated tests cover intent routing, photo request validation, price display and quantity calculations, lead input validation, and admin session signing. They do not call Groq or Neon. Live provider and database behavior should be checked separately with the scenarios in `docs/chat-verification.md` and `docs/admin-inbox.md`.

## Data notes

`data/scrap_materials.csv` is the material snapshot used by `npm run db:seed`. `docs/data-methodology.md` explains source context and the distinction between sourced price ranges and index points. The app does not refresh external price sources automatically.
