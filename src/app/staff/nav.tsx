"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
export function StaffNav({
  logout,
  owner,
}: {
  logout: string;
  owner: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const check = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, []);
  return (
    <nav className="flex flex-wrap items-center gap-5 py-6">
      <a href="/dashboard" className="mr-auto font-bold">
        LedgerFlow · TEST
      </a>
      {owner && <a href="/team">Team</a>}
      <button
        onClick={async () => {
          try {
            await api("session/logout", "POST");
            location.replace(logout);
          } catch {
            setFailed(true);
          }
        }}
      >
        Sign out
      </button>
      {failed && <span role="alert">Sign-out failed. Try again.</span>}
    </nav>
  );
}
