// ==============================================================================
// CONEXIÓN PRISMA CLIENT CON SUPABASE (PostgreSQL) - Next.js App Router
// ==============================================================================
import { PrismaClient } from "../../backend/node_modules/@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL no está configurada. Define la variable de entorno antes de iniciar Next.js.",
  );
}

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;

