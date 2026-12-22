import { readFile } from "node:fs/promises";
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

let databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing. Add it to the root .env file first.");
}

// Neon sometimes displays a shell-ready `psql 'postgresql://…'` command.
// Accept that form as well as the raw connection URL without logging either.
const wrappedPsqlCommand = databaseUrl.match(/^psql\s+(['"])(postgres(?:ql)?:\/\/.*)\1$/s);
if (wrappedPsqlCommand) databaseUrl = wrappedPsqlCommand[2];
if (!/^postgres(?:ql)?:\/\//.test(databaseUrl)) {
  throw new Error("DATABASE_URL must be a PostgreSQL connection URL (or a psql command containing one).");
}

const sql = neon(databaseUrl);
const migration = await readFile("db/migrations/001_create_materials.sql", "utf8");
const seed = await readFile("db/seed/001_materials.sql", "utf8");

// Migration statements contain no semicolons inside quoted strings.
const statements = migration
  .split(/;\s*(?:\r?\n|$)/)
  .map((statement) => statement.trim())
  .filter(Boolean);

try {
  for (const statement of statements) {
    await sql.query(statement);
  }
  await sql.query(seed);

  const rows = await sql`SELECT COUNT(*)::int AS count FROM materials`;
  console.log(`Database setup complete. Materials in Neon: ${rows[0].count}.`);
} catch {
  console.error("Database setup failed. Check that DATABASE_URL is correct and the Neon project is reachable; the connection value was not printed.");
  process.exitCode = 1;
}
