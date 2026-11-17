import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Prisma Postgres on Vercel provides a direct DATABASE_URL for CLI operations
// and, on newer integrations, DATABASE_URL_POOLED for application traffic.
// Older Vercel Postgres/Neon integrations may expose POSTGRES_PRISMA_URL.
const directDatabaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.POSTGRES_URL ||
  process.env.PRISMA_DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL;

const runtimeDatabaseUrl =
  process.env.DATABASE_URL_POOLED ||
  process.env.POSTGRES_PRISMA_URL ||
  directDatabaseUrl;

// The schema datasource still requires DATABASE_URL. Populate it when a legacy
// Vercel integration exposes only POSTGRES_* variables.
if (!process.env.DATABASE_URL && directDatabaseUrl) {
  process.env.DATABASE_URL = directDatabaseUrl;
}

const prismaOptions = {
  log: ["error"] as ("error")[],
  ...(runtimeDatabaseUrl
    ? { datasources: { db: { url: runtimeDatabaseUrl } } }
    : {}),
};

export const db =
  globalForPrisma.prisma ?? new PrismaClient(prismaOptions);

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
