import "dotenv/config";
import { defineConfig } from "prisma/config";

const configuredUrl = process.env.DATABASE_URL?.trim();
const wrappedPsqlUrl = configuredUrl?.match(/^psql\s+(['"])(postgres(?:ql)?:\/\/[\s\S]*)\1$/)?.[2];
const databaseUrl = wrappedPsqlUrl ?? configuredUrl;
if (!databaseUrl) throw new Error("DATABASE_URL is required in the project root .env file.");

export default defineConfig({
  schema: "prisma/schema",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
