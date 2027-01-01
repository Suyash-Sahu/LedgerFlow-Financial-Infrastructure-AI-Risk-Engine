import { expect, test } from "vitest";

const base = "http://localhost:3000/api/v1";
test("signed-out bootstrap exposes only TEST and CSRF", async () => {
  const response = await fetch(base + "/session");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(await response.json()).toEqual({
    mode: "TEST",
    authenticated: false,
    csrfToken: expect.stringMatching(/^[\w-]{43}$/),
  });
}, 30000);

test("anonymous calls cannot read or change staff", async () => {
  for (const [path, method] of [
    ["/members", "GET"],
    ["/members", "POST"],
    ["/members/" + crypto.randomUUID(), "PATCH"],
    ["/session/logout", "POST"],
  ]) {
    const res = await fetch(base + path, { method });
    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toContain(
      "application/problem+json",
    );
  }
}, 30000);

test("protected pages redirect and Keycloak receives a browser-bound PKCE challenge", async () => {
  const origin = new URL(base).origin;
  for (const page of ["/team", "/staff", "/dashboard"]) {
    const r = await fetch(origin + page, { redirect: "manual" });
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("/login");
  }
  const start = await fetch(origin + "/oauth2/authorization/keycloak", {
    redirect: "manual",
  });
  expect(start.status).toBe(303);
  const location = new URL(start.headers.get("location")!);
  expect(location.origin).toBe("http://localhost:8180");
  const params = location.searchParams;
  expect(params.get("code_challenge_method")).toBe("S256");
  expect(params.get("redirect_uri")).toBe(
    origin + "/login/oauth2/code/keycloak",
  );
  for (const name of ["state", "nonce", "code_challenge"])
    expect(params.get(name)?.length).toBeGreaterThan(30);
  const cookie = start.headers.get("set-cookie")!;
  for (const flag of ["HttpOnly", "Secure", "SameSite=lax", "Path=/"])
    expect(cookie).toContain(flag);
  const form = await fetch(location);
  expect((await form.text()).includes('name="username"')).toBe(true);
  const cancel =
    params.get("redirect_uri") +
    "?error=access_denied&state=" +
    params.get("state");
  for (let i = 0; i < 2; i++) {
    const r = await fetch(cancel, {
      headers: { cookie: cookie.split(";")[0] },
      redirect: "manual",
    });
    expect(r.headers.get("location")).toBe(
      origin + "/login?error=" + (i === 0 ? "cancelled" : "expired"),
    );
    expect(r.headers.get("set-cookie")).toBeNull();
  }
}, 30000);
