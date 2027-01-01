export class Failure extends Error {
  constructor(
    readonly status: number,
    code: string,
  ) {
    super(code);
  }
}

type Access = { role: string; active: boolean };
export function requireOwnerRemaining(
  current: Access,
  update: Partial<Access>,
  owners: number,
) {
  const next = { ...current, ...update };
  if (
    current.active &&
    current.role === "OWNER" &&
    (!next.active || next.role !== "OWNER") &&
    owners <= 1
  )
    throw new Failure(409, "LAST_OWNER");
}

export function requireOwner(role: string, authenticatedAt?: Date | null) {
  if (role !== "OWNER") throw new Failure(403, "OWNER_REQUIRED");
  if (authenticatedAt !== undefined) {
    const age = Date.now() - (authenticatedAt?.getTime() ?? 0);
    if (age < 0 || age > 300_000) throw new Failure(403, "FRESH_MFA_REQUIRED");
  }
}

export function verifyMfa(amr: unknown, time: unknown) {
  if (
    !Array.isArray(amr) ||
    !amr.includes("pwd") ||
    !amr.includes("otp") ||
    typeof time !== "number" ||
    !Number.isSafeInteger(time) ||
    time * 1000 > Date.now() ||
    Date.now() - time * 1000 > 300_000
  )
    throw new Failure(403, "MFA_REQUIRED");
  return new Date(time * 1000);
}

export function verifyWrite(
  origin: string | null,
  expected: string,
  csrf: string | null,
  token: string,
) {
  if (origin !== expected || !csrf || csrf !== token)
    throw new Failure(403, "CSRF_REJECTED");
}
