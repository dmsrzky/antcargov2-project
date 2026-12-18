import "dotenv/config";
import { defineConfig } from "prisma/config";

// CLI Prisma (db push / migrate / studio) pakai DIRECT_URL (port 5432),
// karena koneksi pooled (6543) sering bikin db push macet di Supabase.
// Aplikasi saat jalan pakai DATABASE_URL (lihat lib/prisma.ts).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { seed: "tsx prisma/seed.ts" },
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "" },
});
