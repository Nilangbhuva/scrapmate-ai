# ScrapMate AI setup guide

This guide describes the local Windows setup and the external services needed for the full app.

## Project overview

ScrapMate AI is a Next.js 16.5.3 App Router application using React 19 and TypeScript. Prisma 7 connects to Neon PostgreSQL through its serverless adapter. Groq powers chat intent extraction, general answers, and image suggestions. The material sample data is stored in `data/scrap_materials.csv` and imported into Neon by the seed script.

Routes include the public home, chat, material catalogue, and seller request pages; API routes for materials, chat, leads, and admin lead management; and a password-protected `/admin` inbox. Price estimates are derived from database rows and are sample figures, not live offers. There is no separate local backend or local database service to start.

## Laptop compatibility

- Windows 10/11 x64; this laptop reports Windows build 26300.
- Node.js 22.13.1 and npm 11.4.2 are installed. The README asks for Node 22.6 or later and recommends Node 24. Two installed transitive packages report that they require Node 22.18 or later. Tests and the production build completed on the installed Node version, but upgrading to Node 24 (or at least 22.18) is recommended for clean engine compatibility.
- Python 3.12.10 and Git 2.45.2 are installed. Docker and SQLite CLI are not installed; neither is needed for this project.
- Hardware inventory reports an Intel Core i5-1240P with 16 logical processors, 15.7 GB RAM, and 68 GB free on the project drive. GPU details were not available through the current system inspection interface and the app does not require a GPU.

## Requirements

- Node.js 22.18 or later; Node 24 is recommended by the project README.
- npm.
- A Neon PostgreSQL database URL.
- A Groq API key.
- Optional admin password and session signing secret for `/admin`.

## First-time install (PowerShell)

From the project root:

```powershell
npm ci
Copy-Item .env.example .env
```

Open `.env` and set `DATABASE_URL` and `GROQ_API_KEY` to credentials from your own Neon and Groq accounts. Keep `.env` private; it is ignored by Git. The optional `GROQ_MODEL` and `GROQ_VISION_MODEL` values default to `qwen/qwen3.8-27b`.

To enable the private admin inbox, set `ADMIN_DASHBOARD_PASSWORD` and generate a signing secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `ADMIN_SESSION_SECRET`. Use a private admin password rather than the development-only demo password.

Generate Prisma Client and validate the schema:

```powershell
npm run db:generate
npm run db:validate
```

Before applying schema changes, confirm `DATABASE_URL` points to the intended Neon database. Then create/update tables and import the sample materials:

```powershell
npx prisma db push
npm run db:seed:check
npm run db:seed
```

`db:push` changes the target database schema; do not run it against a database that contains unrelated data without reviewing the proposed changes. The seed command upserts sample rows by material and trade name.

## Run locally

```powershell
npm run dev
```

Open `http://localhost:3000`. If Next.js reports a Windows junction or Turbopack worker connection error, run the Webpack development server instead:

```powershell
npx next dev --webpack
```

Useful pages: `/`, `/materials`, `/chat`, `/sell`, and `/admin`.

## Checks

```powershell
npm test
npm run lint
npm run build
npm run start
```

If the Turbopack build fails on Windows with a junction or worker connection error, use the Webpack build:

```powershell
npx next build --webpack
npm run start
```

Automated tests do not require Groq or Neon. Full chat, catalogue, and seller persistence checks require valid external credentials and a seeded Neon database. The documented live scenarios are in `docs/chat-verification.md`; admin inbox checks are in `docs/admin-inbox.md`.

## Deploy to Vercel

The Vercel CLI project `scrapmate-ai` is linked to this repository and its GitHub repository. Before the first deployment, add these variables in the Vercel project’s **Settings → Environment Variables** for Production (and Preview if those deployments should use the services too):

- `DATABASE_URL` — the Neon PostgreSQL connection string.
- `GROQ_API_KEY` — the Groq API key.
- `ADMIN_DASHBOARD_PASSWORD` and `ADMIN_SESSION_SECRET` — optional; both are needed to enable `/admin`.
- `GROQ_MODEL` and `GROQ_VISION_MODEL` — optional; defaults are defined in `.env.example`.

Do not add `.env` or `.env.local` to Git. Vercel CLI may create `.env.local` for local Vercel development; it is already covered by the repository’s `.env*` ignore rule.

Before sending traffic to the production site, use the intended production `DATABASE_URL` locally to generate and apply the Prisma schema and seed the material rows, following the commands above. Then deploy from the linked project:

```powershell
npx vercel deploy --prod
```

Vercel uses the project’s `next build` command. The current public deployment is [scrapmate-ai.vercel.app](https://scrapmate-ai.vercel.app). Vercel Authentication is disabled so evaluators can open the public pages without signing in; `/admin` remains protected by the application’s own admin session.

## Verified on this laptop

- `npm ci` installed the lockfile dependencies. npm emitted upstream ESLint peer and Node engine warnings. The audit advisories are in Prisma tooling dependencies; npm's suggested fix would downgrade Prisma across a major version, so no automatic fix was applied.
- `npm test`: all 11 tests passed.
- `npm run lint`: passed.
- `npm run db:seed:check`: validated all 28 material rows without database changes.
- `npm run db:validate`: passed.
- `npm run db:generate`: generated Prisma Client 7.10.1.
- `npx next build --webpack`: production compilation, TypeScript checks, and static page generation passed. A normal Turbopack build hit a junction permission error and then a blocked loopback worker connection in this managed execution environment.
- `npx next dev --webpack` reached its ready state. Local HTTP requests from this managed execution environment were blocked, so page responses were not verified here.
- Production QA: the public landing, materials, chat, and sell pages rendered without authentication; English and Hinglish chat flows passed; the cardboard condition follow-up and ₹10–₹13/kg sample estimate for 100 kg passed; `/api/materials` returned 28 rows; invalid lead input returned 400; unauthenticated `/api/admin/leads` returned 401.

The Neon production branch is configured and seeded with 28 materials; live Groq chat requests and database-backed API checks have passed. Mobile layout should still be checked on a real phone or browser device emulator before submission; the production QA run covered a desktop browser viewport.
