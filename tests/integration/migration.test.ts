import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { Client } from "pg";
import { expect, test, vi } from "vitest";
import { database } from "../../src/server/database";

test("migrations are repeatable and runtime roles cannot change schema", async () => {
  const password = randomBytes(24).toString("hex");
  const db = await new PostgreSqlContainer("postgres:17-alpine@sha256:b0f9560a2de083e2cc7382e75f808c7381a32852a7ec49117deedb300e552b24")
    .withPassword(password)
    .withEnvironment({
      OWNER_PASSWORD: password, WEB_PASSWORD: password,
      WORKER_PASSWORD: password, KC_PASSWORD: password,
    })
    .withCopyFilesToContainer([{ source: "ops/init.sql", target: "/docker-entrypoint-initdb.d/init.sql" }])
    .start();
  const url = (role: string) => {
    const uri = new URL(db.getConnectionUri());
    uri.pathname = "/ledgerflow";
    uri.username = role;
    return uri.href;
  };
  const owner = new Client({ connectionString: url("lf_owner") });
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
        env: { ...process.env, DIRECT_URL: url("lf_owner"), SHADOW_DATABASE_URL: undefined },
      });
    }
    await owner.connect();
    vi.stubEnv("DATABASE_URL", url("lf_web"));
    const prisma = database();
    try {
      expect(database()).toBe(prisma);
      expect(await prisma.merchant.count()).toBe(0);
      expect(await prisma.member.count()).toBe(0);
    } finally {
      await prisma.$disconnect();
      vi.unstubAllEnvs();
    }
    const applied = await owner.query("SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL");
    expect(applied.rows.length).toBeGreaterThan(0);
    expect(new Set(applied.rows.map(row => row.migration_name)).size).toBe(applied.rows.length);
    for (const table of ["merchants","members","audit_events","staff_sessions"]) {
      expect((await owner.query("SELECT * FROM " + table)).rowCount).toBe(0);
    }
    for (const role of ["lf_web", "lf_worker"]) {
      const client = new Client({ connectionString: url(role) });
      await client.connect();
      try {
        await client.query("SELECT * FROM merchants");
        for (const sql of ["DROP TABLE audit_events", "CREATE TABLE forbidden(id int)",
          "DELETE FROM audit_events", "UPDATE audit_events SET action='edit'"]) {
          await expect(client.query(sql)).rejects.toMatchObject({ code: "42501" });
        }
        if (role === "lf_worker") {
          await expect(client.query("SELECT * FROM staff_sessions")).rejects.toMatchObject({code:"42501"});
        }
      } finally { await client.end(); }
    }
    // Only exercise constraints in this disposable database. No transaction data.
    const insert = "INSERT INTO merchants(display_name,environment,provider_account_ref) VALUES ('constraint','TEST','constraint')";
    await owner.query(insert);
    await expect(owner.query(insert.replace("'TEST','constraint'", "'TEST','another'")))
      .rejects.toMatchObject({ code: "23505", constraint: "merchant_singleton" });
    const member = "INSERT INTO members(issuer,subject,display_name,role) VALUES ('test','unique','constraint','OWNER') RETURNING id";
    const { rows } = await owner.query(member);
    await expect(owner.query(member)).rejects.toMatchObject({ code: "23505" });
    await expect(owner.query(
      "INSERT INTO staff_sessions(member_id,member_version,token_digest,csrf_digest,expires_at) VALUES ($1,0,$2,$3,now()+interval '9 hours')",
      [rows[0].id, randomBytes(32), randomBytes(32)],
    )).rejects.toMatchObject({ code: "23514" });
    for (const field of ["environment='LIVE'", "provider_account_ref='other'", "currency='USD'"]) {
      await expect(owner.query("UPDATE merchants SET " + field)).rejects.toMatchObject({code:"23514"});
    }
  } finally {
    await owner.end();
    await db.stop();
  }
}, 180_000);
