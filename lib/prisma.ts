import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { PrismaClient } from "@/src/generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) throw new Error("DATABASE_URL is not configured.");

const normalizedUrl = databaseUrl.match(/^psql\s+(['"])(postgres(?:ql)?:\/\/[\s\S]*)\1$/)?.[2] ?? databaseUrl;
neonConfig.webSocketConstructor = ws;
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  adapter: new PrismaNeon({ connectionString: normalizedUrl }),
});

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
