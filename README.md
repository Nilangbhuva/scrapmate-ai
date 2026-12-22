# ScrapMate AI

ScrapMate AI is a demo assistant that helps people identify common recyclable materials, inspect an indicative sample price dataset, and prepare a scrap listing. Prices are examples from named sources; they are not live quotes or guaranteed buyer offers.

## Run locally

Requirements: Node.js and npm, a Neon PostgreSQL database, and a Groq API key.

1. Install packages with `npm install`.
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and `GROQ_API_KEY`. Keep `.env` private.
3. Generate the Prisma client with `npm run db:generate`.
4. Validate the schema with `npm run db:validate`.
5. Sync the Prisma schema to the development database with `npx prisma db push` if it has not already been synced.
6. Start the app with `npm run dev` and open `http://localhost:3000`.

`GROQ_MODEL` is optional; the default is `qwen/qwen3.8-27b`.

## What is included

- `/` — ScrapMate introduction and sample materials.
- `/materials` — searchable material catalogue, category filters, source context, and indicative sample prices.
- `/chat` — AI-assisted material matching, price lookup from the Neon dataset, quantity estimates, follow-up questions for missing grade/condition, and marketplace listing guidance.
- `GET /api/materials` — public catalogue data.
- `POST /api/chat` — chat extraction and dataset-backed responses. The model extracts intent and material details; price values come from matched database rows, not model output.
- `prisma/schema/` — multi-file Prisma schema.
- `docs/data-methodology.md` — source coverage and dataset rules.
- `docs/chat-verification.md` — locally verified chat scenarios.

## Checks

Run `npm run lint` and `npm run build` before packaging a change. Live chat checks require the local app, database, and Groq credentials to be available.

## Price limits

Every displayed figure is an indicative assignment sample. Actual offers vary by grade, quantity, location, buyer, and pickup. If the dataset has no matching priced material, ScrapMate says so instead of inventing a price.
