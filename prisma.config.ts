import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Testcontainers and deployment jobs supply their own connection.
if (!process.env.DIRECT_URL) config({ path: "ops/.env.migrate", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: process.env.DIRECT_URL ? {
    url: process.env.DIRECT_URL,
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  } : undefined,
});
