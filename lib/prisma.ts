import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * Satu PrismaClient untuk seluruh app (di dev, disimpan di global supaya hot
 * reload tidak membuka koneksi baru terus-menerus).
 *
 * Prisma 7 tidak lagi pakai "query engine" biner — koneksi lewat driver `pg`
 * biasa (adapter). Efeknya: build di Vercel lebih ringan dan tidak ada urusan
 * binaryTargets.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diisi");
  const adapter = new PrismaPg({ connectionString, max: 5 });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
