import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ZodError } from "zod";
import { database } from "./database";
import { Failure, verifyWrite } from "./policy";

export function origin() {
  const value = process.env.PUBLIC_ORIGIN;
  if (
    !value ||
    new URL(value).origin !== value ||
    (!value.startsWith("https://") &&
      !(
        process.env.NODE_ENV === "development" &&
        value === "http://localhost:3000"
      ))
  )
    throw new Failure(503, "INVALID_ORIGIN");
  return value;
}
export const opaque = () => randomBytes(32).toString("base64url");
export const hash = (s: string) => createHash("sha256").update(s).digest();
export const csrf = (s: string) => hash("csrf:" + s).toString("base64url");
export const staffCookie = "__Host-lf-staff";
export const flags = {
  secure: true,
  httpOnly: true,
  path: "/",
  sameSite: "lax" as const,
};
export const fields = {
  id: true,
  displayName: true,
  role: true,
  active: true,
  version: true,
} as const;
export const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

export async function session() {
  const token = (await cookies()).get(staffCookie)?.value;
  if (!token) return null;
  const db = database();
  const now = new Date();
  const row = await db.staffSession.findUnique({
    where: { tokenDigest: hash(token) },
    include: { member: { select: fields } },
  });
  if (
    !row ||
    !row.authenticatedAt ||
    !row.member.active ||
    row.memberVersion !== row.member.version ||
    row.revokedAt ||
    row.expiresAt <= now ||
    now.getTime() - row.lastSeenAt.getTime() >= 1200000
  )
    return null;
  const csrfToken = csrf(token);
  if (!hash(csrfToken).equals(row.csrfDigest)) return null;
  const updated = await db.staffSession.updateMany({
    where: {
      id: row.id,
      revokedAt: null,
      member: { active: true, version: row.memberVersion },
    },
    data: { lastSeenAt: now },
  });
  return updated.count
    ? {
        id: row.id,
        member: row.member,
        authenticatedAt: row.authenticatedAt,
        csrfToken,
      }
    : null;
}

export async function authenticated(req: Request) {
  const current = await session();
  if (!current) throw new Failure(401, "SIGN_IN_REQUIRED");
  if (req.method !== "GET")
    verifyWrite(
      req.headers.get("origin"),
      origin(),
      req.headers.get("x-csrf-token"),
      current.csrfToken,
    );
  return current;
}

export async function handle(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (error) {
    const failure =
      error instanceof Failure
        ? error
        : error instanceof ZodError || error instanceof SyntaxError
          ? new Failure(400, "INVALID_INPUT")
          : new Failure(503, "SERVICE_UNAVAILABLE");
    const traceId = crypto.randomUUID();
    if (failure.status === 403)
      console.warn("Staff authorization denied", failure.message, traceId);
    return NextResponse.json(
      {
        status: failure.status,
        code: failure.message,
        title: failure.message.replaceAll("_", " "),
        traceId,
      },
      {
        status: failure.status,
        headers: { ...headers, "Content-Type": "application/problem+json" },
      },
    );
  }
}
