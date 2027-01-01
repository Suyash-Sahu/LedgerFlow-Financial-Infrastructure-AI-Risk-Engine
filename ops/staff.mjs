import { config } from "dotenv";
config({ path: "ops/.env", quiet: true });
const host = "http://localhost:8180";
const token = await fetch(
  host + "/realms/master/protocol/openid-connect/token",
  {
    method: "POST",
    body: new URLSearchParams({
      client_id: "admin-cli",
      grant_type: "password",
      username: "admin",
      password: process.env.KC_ADMIN_PASSWORD,
    }),
  },
);
if (!token.ok) throw Error("local administrator unavailable " + token.status);
const { access_token } = await token.json();
async function kc(path, method = "GET", body) {
  const r = await fetch(host + "/admin/" + path, {
    method,
    headers: {
      Authorization: "Bearer " + access_token,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw Error(method + " " + path + " " + r.status);
  return r.headers.get("content-type")?.includes("json") && r.status !== 204
    ? r.json()
    : null;
}

import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { parse } from "dotenv";
import pg from "pg";

const realm = "ledgerflow-staff";
const path = "realms/" + realm;
const issuer = host + "/" + path;
const origin = "http://localhost:3000";
const clientId = "ledgerflow-web";
// Keycloak defaults omitted AMR lifetimes to zero seconds. Both factors
// must still be present when the authorization code is exchanged.
const referenceAge = "300";
const local = parse(readFileSync(".env.local"));
const secret = local.OIDC_CLIENT_SECRET || randomBytes(32).toString("hex");
if (!(await kc("realms")).some((r) => r.realm === realm)) {
  const steps = ["auth-username-password-form", "auth-otp-form"];
  const methods = ["pwd", "otp"];
  await kc("realms", "POST", {
    realm,
    enabled: true,
    registrationAllowed: false,
    bruteForceProtected: true,
    sslRequired: "external",
    resetPasswordAllowed: false,
    browserFlow: "Staff MFA",
    authenticationFlows: [
      {
        alias: "Staff MFA",
        providerId: "basic-flow",
        topLevel: true,
        builtIn: false,
        authenticationExecutions: steps.map((authenticator, i) => ({
          authenticator,
          authenticatorConfig: methods[i],
          priority: (i + 1) * 10,
          requirement: "REQUIRED",
          authenticatorFlow: false,
          userSetupAllowed: true,
        })),
      },
    ],
    authenticatorConfig: methods.map((alias) => ({
      alias,
      config: {
        "default.reference.value": alias,
        "default.reference.maxAge": referenceAge,
      },
    })),
    clients: [
      {
        clientId,
        secret,
        enabled: true,
        protocol: "openid-connect",
        publicClient: false,
        standardFlowEnabled: true,
        directAccessGrantsEnabled: false,
        implicitFlowEnabled: false,
        redirectUris: [origin + "/login/oauth2/code/keycloak"],
        attributes: {
          "pkce.code.challenge.method": "S256",
          "post.logout.redirect.uris": origin + "/login",
        },
        protocolMappers: [
          {
            name: "staff-amr",
            protocol: "openid-connect",
            protocolMapper: "oidc-amr-mapper",
            config: { "id.token.claim": "true", "access.token.claim": "true" },
          },
        ],
      },
    ],
  });
  appendFileSync(
    ".env.local",
    "\nPUBLIC_ORIGIN=" +
      origin +
      "\nOIDC_ISSUER=" +
      issuer +
      "\nOIDC_CLIENT_ID=" +
      clientId +
      "\nOIDC_CLIENT_SECRET=" +
      secret +
      "\n",
  );
}
const [client] = await kc(path + "/clients?clientId=" + clientId);
if (
  !client ||
  (await kc(path + "/clients/" + client.id + "/client-secret")).value !== secret
)
  throw Error("Existing client differs from local configuration");
const flow = await kc(path + "/authentication/flows/Staff%20MFA/executions");
const expected = [
  ["auth-username-password-form", "pwd"],
  ["auth-otp-form", "otp"],
];
if (flow.length !== expected.length) throw Error("Check MFA flow");
for (const [index, step] of flow.entries()) {
  const [provider, method] = expected[index];
  if (step.providerId !== provider || step.requirement !== "REQUIRED" ||
      !step.authenticationConfig) throw Error("Unexpected staff authentication flow");
  const endpoint = path + "/authentication/config/" + step.authenticationConfig;
  const settings = await kc(endpoint);
  if (settings.config["default.reference.value"] !== method)
    throw Error("Unexpected authentication method reference");
  if (settings.config["default.reference.maxAge"] !== referenceAge) {
    settings.config["default.reference.maxAge"] = referenceAge;
    await kc(endpoint, "PUT", settings);
  }
  const saved = await kc(endpoint);
  if (saved.config["default.reference.maxAge"] !== referenceAge ||
      saved.config["default.reference.value"] !== method)
    throw Error("Could not verify authentication method lifetime");
}
console.log(
  "Required authentication:",
  flow.map((s) => s.providerId),
);
const [action, username] = process.argv.slice(2);
if (action) {
  if (!username || !/^[a-z0-9_.-]{1,64}$/.test(username))
    throw Error("Supply local username");
  const find = async () =>
    (await kc(path + "/users?exact=true&username=" + username))[0];
  let user = await find();
  if (action === "invite" && !user) {
    const password = randomBytes(20).toString("base64url");
    writeFileSync(
      "ops/.env.invite-" + username,
      "PASSWORD=" + password + "\n",
      { flag: "wx", mode: 0o600 },
    );
    await kc(path + "/users", "POST", {
      username,
      enabled: true,
      requiredActions: ["UPDATE_PASSWORD", "CONFIGURE_TOTP"],
      credentials: [{ type: "password", value: password, temporary: true }],
    });
    user = await find();
  }
  if (!user?.enabled || user.username !== username)
    throw Error("No enabled matching identity");
  if (action === "subject") console.log(user.id);
  if (action === "owner") {
    const { DIRECT_URL } = parse(readFileSync("ops/.env.migrate"));
    if (new URL(DIRECT_URL).host !== "127.0.0.1:55432")
      throw Error("Local use only");
    const db = new pg.Client({ connectionString: DIRECT_URL });
    await db.connect();
    try {
      await db.query("BEGIN");
      await db.query("LOCK TABLE members IN EXCLUSIVE MODE");
      if ((await db.query("SELECT 1 FROM members LIMIT 1")).rowCount)
        throw Error("Already provisioned");
      const { rows } = await db.query(
        "INSERT INTO members(issuer,subject,display_name,role) VALUES($1,$2,$3,'OWNER') RETURNING id",
        [issuer, user.id, username],
      );
      await db.query(
        "INSERT INTO audit_events(action,resource,trace_id,outcome) VALUES('OWNER_BOOTSTRAP',$1,gen_random_uuid()::text,'SUCCESS')",
        [rows[0].id],
      );
      await db.query("COMMIT");
    } finally {
      await db.end();
    }
    console.log("Initial owner provisioned");
  }
}
