# ScrapMate AI

ScrapMate AI helps people identify common recyclable materials, inspect an indicative sample price dataset, and prepare a scrap sale request. It is an assignment demo: prices are not live quotes, and a submitted request does not confirm a buyer or pickup.

## Requirements

- Node.js 22.6 or later (Node 24 is recommended)
- npm
- A Neon PostgreSQL database
- A Groq API key

## Run locally

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` and `GROQ_API_KEY`. `GROQ_MODEL` and `GROQ_VISION_MODEL` are optional; both default to `qwen/qwen3.8-27b`.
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
- `GET /api/materials` — material catalogue data.
- `POST /api/chat` — intent extraction and dataset-backed estimates.
- `POST /api/leads` — validates consent and lead details, then stores the request in Neon.

## Checks

```sh
npm run lint
npm test
npm run build
```

The automated tests cover intent routing, price display and quantity calculations, and lead input validation. They do not call Groq or Neon. Live provider and database behavior should be checked separately with the scenarios in `docs/chat-verification.md`.

## Data notes

`data/scrap_materials.csv` is the material snapshot used by `npm run db:seed`. `docs/data-methodology.md` explains source context and the distinction between sourced price ranges and index points. The app does not refresh external price sources automatically.
