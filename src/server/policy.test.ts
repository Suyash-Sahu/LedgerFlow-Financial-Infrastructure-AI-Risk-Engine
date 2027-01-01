import { expect, test } from "vitest";
import {
  requireOwner,
  requireOwnerRemaining,
  verifyMfa,
  verifyWrite,
} from "./policy";

test("only active owners may administer staff with recent MFA", () => {
  for (const role of ["REVIEWER", "AUDITOR", "FINANCE"])
    expect(() => requireOwner(role, new Date())).toThrow("OWNER_REQUIRED");
  expect(() => requireOwner("OWNER", null)).toThrow("FRESH_MFA_REQUIRED");
  expect(() => requireOwner("OWNER", new Date(Date.now() - 301000))).toThrow(
    "FRESH_MFA_REQUIRED",
  );
  expect(() => requireOwner("OWNER", new Date())).not.toThrow();
});

test("password alone or old authorization cannot establish verified MFA", () => {
  const now = Math.floor(Date.now() / 1000);
  for (const methods of [null, ["pwd"], ["otp"], "pwd otp"])
    expect(() => verifyMfa(methods, now)).toThrow("MFA_REQUIRED");
  expect(() => verifyMfa(["pwd", "otp"], now - 301)).toThrow("MFA_REQUIRED");
  expect(verifyMfa(["pwd", "otp"], now)).toEqual(new Date(now * 1000));
});

test("prevent suspending or demoting the last active owner", () => {
  const owner = { role: "OWNER", active: true };
  for (const change of [{ role: "FINANCE" }, { active: false }]) {
    expect(() => requireOwnerRemaining(owner, change, 1)).toThrow("LAST_OWNER");
    expect(() => requireOwnerRemaining(owner, change, 2)).not.toThrow();
  }
});

test("reject missing CSRF and cross-origin writes", () => {
  const origin = "http://localhost:3000";
  const token = crypto.randomUUID();
  expect(() => verifyWrite(origin, origin, null, token)).toThrow(
    "CSRF_REJECTED",
  );
  expect(() => verifyWrite(origin, origin, "wrong", token)).toThrow(
    "CSRF_REJECTED",
  );
  expect(() => verifyWrite(null, origin, token, token)).toThrow(
    "CSRF_REJECTED",
  );
  expect(() =>
    verifyWrite("https://other.invalid", origin, token, token),
  ).toThrow("CSRF_REJECTED");
  expect(() => verifyWrite(origin, origin, token, token)).not.toThrow();
});
