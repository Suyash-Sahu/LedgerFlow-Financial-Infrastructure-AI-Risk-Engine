import { redirect } from "next/navigation";
import { session } from "@/server/staff";
import { logoutUrl } from "@/server/oidc";
import { StaffNav } from "../staff/nav";
import { Team } from "./team";
export default async function TeamPage() {
  const current = await session();
  if (!current) redirect("/login");
  if (current.member.role !== "OWNER") redirect("/dashboard");
  return (
    <main className="mx-auto max-w-5xl p-6">
      <StaffNav logout={logoutUrl()} owner />
      <Team issuer={process.env.OIDC_ISSUER!} />
    </main>
  );
}
