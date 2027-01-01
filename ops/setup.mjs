import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "dotenv";

const keys = ["POSTGRES_PASSWORD", "OWNER_PASSWORD", "WEB_PASSWORD",
  "WORKER_PASSWORD", "KC_PASSWORD", "KC_ADMIN_PASSWORD"];
const write = (file, data) => writeFileSync(file, data, {flag:"wx", mode:0o600});
if (!existsSync("ops/.env")) {
  write("ops/.env", keys.map(k => k + "=" + randomBytes(32).toString("hex")).join("\n") + "\n");
}
const passwords = parse(readFileSync("ops/.env"));
const url = (role, key, database = "ledgerflow") => {
  if (!passwords[key]) throw new Error("Missing " + key);
  return "postgresql://" + role + ":" + encodeURIComponent(passwords[key]) + "@127.0.0.1:55432/" + database;
};
if (!existsSync("ops/.env.migrate")) {
  write("ops/.env.migrate", "DIRECT_URL=" + url("lf_owner","OWNER_PASSWORD") +
    "\nSHADOW_DATABASE_URL=" + url("lf_owner","OWNER_PASSWORD","ledgerflow_shadow") + "\n");
}
mkdirSync("worker", {recursive:true});
if (!existsSync("worker/.env")) {
  write("worker/.env", "APP_MODE=TEST\nDATABASE_URL=" + url("lf_worker","WORKER_PASSWORD") + "\n");
}
const local = existsSync(".env.local") ? readFileSync(".env.local","utf8") : "APP_MODE=TEST\n";
if (!("DATABASE_URL" in parse(local))) {
  writeFileSync(".env.local", local.trimEnd() + "\nDATABASE_URL=" + url("lf_web","WEB_PASSWORD") + "\n", {mode:0o600});
}
