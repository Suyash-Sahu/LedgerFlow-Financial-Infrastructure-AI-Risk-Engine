import "server-only";
import * as oidc from "openid-client";
import { NextRequest, NextResponse } from "next/server";
import { database } from "./database";
import {
  csrf,
  flags,
  hash,
  headers,
  opaque,
  origin,
  staffCookie,
} from "./staff";
import { Failure, verifyMfa } from "./policy";

const pending = "__Host-lf-login";
const callback = () => origin() + "/login/oauth2/code/keycloak";
const redirect = (url: string | URL) =>
  NextResponse.redirect(url, { status: 303, headers });

async function provider() {
  const {
    OIDC_CLIENT_ID: id,
    OIDC_CLIENT_SECRET: secret,
    OIDC_ISSUER: issuer,
  } = process.env;
  if (!id || !secret || !issuer) throw new Failure(503, "OIDC_UNAVAILABLE");
  const local =
    process.env.NODE_ENV === "development" &&
    issuer === "http://localhost:8180/realms/ledgerflow-staff";
  return oidc.discovery(new URL(issuer), id, secret, undefined, {
    execute: local
      ? [oidc.allowInsecureRequests, oidc.enableNonRepudiationChecks]
      : [oidc.enableNonRepudiationChecks],
    timeout: 8,
  });
}

export async function login() {
  const config = await provider();
  const verifier = oidc.randomPKCECodeVerifier(),
    state = oidc.randomState(),
    nonce = oidc.randomNonce();
  const browser = opaque();
  const url = oidc.buildAuthorizationUrl(config, {
    scope: "openid profile",
    redirect_uri: callback(),
    response_type: "code",
    state,
    nonce,
    prompt: "login",
    max_age: "300",
    code_challenge_method: "S256",
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
  });
  const db = database();
  await db.staffLogin.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.staffLogin.create({
    data: {
      stateHash: hash(state),
      browserHash: hash(browser),
      nonce,
      verifier,
      expiresAt: new Date(Date.now() + 600000),
    },
  });
  const res = redirect(url);
  res.cookies.set(pending, browser, { ...flags, maxAge: 600 });
  return res;
}

export async function finish(req: NextRequest) {
  const state = req.nextUrl.searchParams.get("state"),
    browser = req.cookies.get(pending)?.value;
  if (!state || !browser) throw new Failure(400, "INVALID_LOGIN");
  const db = database();
  const flow = await db.staffLogin.findUnique({
    where: { stateHash: hash(state) },
  });
  if (
    !flow ||
    flow.expiresAt <= new Date() ||
    !hash(browser).equals(flow.browserHash) ||
    !(await db.staffLogin.deleteMany({ where: { stateHash: flow.stateHash } }))
      .count
  )
    throw new Failure(400, "EXPIRED_LOGIN");
  if (req.nextUrl.searchParams.has("error"))
    throw new Failure(400, "CANCELLED");
  const config = await provider();
  const tokens = await oidc.authorizationCodeGrant(
    config,
    new URL(callback() + req.nextUrl.search),
    {
      expectedState: state,
      expectedNonce: flow.nonce,
      pkceCodeVerifier: flow.verifier,
      maxAge: 300,
    },
  );
  const claims = tokens.claims();
  if (
    !claims ||
    claims.iss !== process.env.OIDC_ISSUER ||
    !claims.sub ||
    (claims.azp && claims.azp !== process.env.OIDC_CLIENT_ID)
  )
    throw new Failure(403, "INVALID_IDENTITY");
  const authenticatedAt = verifyMfa(claims.amr, claims.auth_time);
  const identity = { issuer: claims.iss, subject: claims.sub };
  const displayName = String(claims.preferred_username || claims.sub).slice(
    0,
    128,
  );
  const token = opaque();
  const previous = req.cookies.get(staffCookie)?.value;
  const allowed = await db.$transaction(async (tx) => {
    const member = await tx.member.findUnique({
      where: { issuer_subject: identity },
    });
    if (previous)
      await tx.staffSession.updateMany({
        where: { tokenDigest: hash(previous) },
        data: { revokedAt: new Date() },
      });
    if (!member) {
      await tx.verifiedStaff.upsert({
        where: { issuer_subject: identity },
        create: { ...identity, displayName, verifiedAt: authenticatedAt },
        update: { displayName, verifiedAt: authenticatedAt },
      });
      return false;
    }
    if (!member.active) return false;
    await tx.staffSession.create({
      data: {
        memberId: member.id,
        memberVersion: member.version,
        authenticatedAt,
        tokenDigest: hash(token),
        csrfDigest: hash(csrf(token)),
        expiresAt: new Date(Date.now() + 28800000),
      },
    });
    return true;
  });
  const res = redirect(
    origin() + (allowed ? "/dashboard" : "/login?error=denied"),
  );
  res.cookies.set(pending, "", { ...flags, maxAge: 0 });
  res.cookies.set(staffCookie, allowed ? token : "", {
    ...flags,
    maxAge: allowed ? 28800 : 0,
  });
  return res;
}

export function logoutUrl() {
  const url = new URL(
    process.env.OIDC_ISSUER + "/protocol/openid-connect/logout",
  );
  url.searchParams.set("client_id", process.env.OIDC_CLIENT_ID!);
  url.searchParams.set("post_logout_redirect_uri", origin() + "/login");
  return url.href;
}
