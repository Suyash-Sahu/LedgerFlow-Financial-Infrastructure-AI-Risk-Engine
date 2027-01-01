import type { components } from "./api.generated";
type Session = components["schemas"]["Session"];

async function read<T>(response: Response): Promise<T> {
  if (!response.ok) {
    if (response.status === 401) window.location.replace("/login");
    const problem = await response.json().catch(() => null);
    throw new Error(problem?.code || "SERVICE_UNAVAILABLE");
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  key?: string,
) {
  const endpoint = new URL("/api/v1/" + path, location.origin);
  if (
    endpoint.origin !== location.origin ||
    !endpoint.pathname.startsWith("/api/v1/")
  )
    throw Error("INVALID_PATH");
  const headers = new Headers();
  if (method !== "GET") {
    const session = await read<Session>(
      await fetch("/api/v1/session", { cache: "no-store" }),
    );
    headers.set("X-CSRF-TOKEN", session.csrfToken);
    if (key) headers.set("Idempotency-Key", key);
    if (body) headers.set("Content-Type", "application/json");
  }
  return read<T>(
    await fetch(endpoint, {
      method,
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
    }),
  );
}
