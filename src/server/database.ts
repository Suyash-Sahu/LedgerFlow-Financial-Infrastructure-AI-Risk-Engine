import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const runtime = globalThis as typeof globalThis & { ledgerflowDb?: PrismaClient };

// Lazily create one pool per process, including during Next.js hot reload.
export function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");
  return runtime.ledgerflowDb ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      max: 4,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    }),
  });
}
