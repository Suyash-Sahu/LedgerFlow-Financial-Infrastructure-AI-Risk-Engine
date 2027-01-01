import { redirect } from "next/navigation";
import { session } from "@/server/staff";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (!error && (await session())) redirect("/dashboard");
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <section className="panel max-w-md">
        <p className="label">LedgerFlow · TEST</p>
        <h1>Staff sign-in</h1>
        <p>
          Use your Keycloak account and authenticator app to access the team
          workspace.
        </p>
        {error && (
          <p role="alert">
            {error === "denied"
              ? "Access requires an active staff membership. Contact your owner."
              : error === "mfa"
                ? "MFA confirmation required. If you just enrolled, sign in again with your code."
                : "Sign-in expired or failed. Please try again."}
          </p>
        )}
        <a className="action" href="/oauth2/authorization/keycloak">
          Continue with Keycloak →
        </a>
      </section>
    </main>
  );
}
