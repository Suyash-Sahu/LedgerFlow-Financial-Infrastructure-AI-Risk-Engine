import { redirect } from "next/navigation";
import { session } from "@/server/staff";
import { logoutUrl } from "@/server/oidc";
import { StaffNav } from "../staff/nav";
export default async function Dashboard() {
  const current = await session();
  if (!current) redirect("/login");
  return (
    <main className="mx-auto max-w-5xl p-6">
      <StaffNav logout={logoutUrl()} owner={current.member.role === "OWNER"} />
      <section className="panel">
        <p className="label">{current.member.role}</p>
        <h1>Welcome, {current.member.displayName}</h1>
        <p>
          Collection reports aren’t available yet. Live payments are disabled.
        </p>
      </section>
    </main>
  );
}
