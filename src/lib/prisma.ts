// ==============================================================================
// CONEXIÓN PRISMA CLIENT CON SUPABASE (PostgreSQL) - Next.js App Router
// ==============================================================================
import { PrismaClient } from "../../backend/node_modules/@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    datasources: {
      db: {
        url:
          process.env.DATABASE_URL ||
          "postgresql://postgres.uksbckozjanwnvvuvtwu:ejX%2CqsP8R4Tx%253%24@aws-1-us-west-2.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require",
      },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;

