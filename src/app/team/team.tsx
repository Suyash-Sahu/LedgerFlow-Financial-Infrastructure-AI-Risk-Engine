"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { components } from "@/lib/api.generated";

type Members = components["schemas"]["MemberList"];
const roles = ["OWNER", "FINANCE", "REVIEWER", "AUDITOR"];
const options = roles.map((r) => <option key={r}>{r}</option>);

export function Team({ issuer }: { issuer: string }) {
  const [data, setData] = useState<Members>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<Members>("members")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  async function save(path: string, body: object) {
    if (
      !confirm(
        "Confirm this membership change? Existing sessions for this member will end.",
      )
    )
      return;
    setBusy(true);
    setError("");
    const intent = JSON.stringify([path, body]);
    try {
      const prior = JSON.parse(
        sessionStorage.getItem("staff-command") || "null",
      );
      const key = prior?.intent === intent ? prior.key : crypto.randomUUID();
      sessionStorage.setItem("staff-command", JSON.stringify({ key, intent }));
      await api(path, path === "members" ? "POST" : "PATCH", body, key);
      sessionStorage.removeItem("staff-command");
      location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h1>Team access</h1>
      <p>
        New staff must sign in through Keycloak first. Use their verified
        subject ID within 24 hours.
      </p>
      <form
        className="my-6 flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void save("members", {
            issuer,
            ...Object.fromEntries(new FormData(e.currentTarget)),
          });
        }}
      >
        <input
          aria-label="Keycloak subject"
          name="subject"
          placeholder="Keycloak subject ID"
          required
        />
        <select name="role" aria-label="New member role" defaultValue="AUDITOR">
          {options}
        </select>
        <button disabled={busy}>Add member</button>
      </form>
      {error && (
        <p role="alert">
          {error.replaceAll("_", " ")} ·{" "}
          <a className="underline" href="/oauth2/authorization/keycloak">
            Verify sign-in again
          </a>
        </p>
      )}
      {!data && !error && <p>Loading team…</p>}
      {data?.items.map((m) => (
        <div
          key={m.id}
          className="flex flex-wrap gap-3 items-center py-4 border-t border-slate-200"
        >
          <strong className="mr-auto">
            {m.displayName} · {m.active ? "Active" : "Suspended"}
          </strong>
          <select
            aria-label={"Role for " + m.displayName}
            value={m.role}
            disabled={busy}
            onChange={(e) =>
              void save("members/" + m.id, {
                role: e.target.value,
                version: m.version,
              })
            }
          >
            {options}
          </select>
          <button
            disabled={busy}
            onClick={() =>
              void save("members/" + m.id, {
                active: !m.active,
                version: m.version,
              })
            }
          >
            {m.active ? "Suspend" : "Reactivate"}
          </button>
        </div>
      ))}
      {data?.nextCursor && (
        <button
          disabled={busy}
          onClick={async () => {
            try {
              setData(await api<Members>("members?cursor=" + data.nextCursor));
            } catch {
              setError("Unable to load team");
            }
          }}
        >
          Next page
        </button>
      )}
    </section>
  );
}
