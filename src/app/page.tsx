import { config } from "@/server/environment";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
          <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
            <rect width="36" height="36" rx="10" fill="#095c51" />
            <path
              d="M10 9v17h16M16 19h10M16 12h7"
              stroke="white"
              strokeWidth="3"
              fill="none"
            />
          </svg>
          LedgerFlow
        </h1>
        <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
          <span className="font-medium">Payment environment</span>
          <strong className="rounded-md bg-amber-100 px-3 py-1 font-mono text-sm tracking-wide text-amber-950">
            {config.APP_MODE}
          </strong>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Live payments are disabled.
        </p>
        <a className="action" href="/staff">
          Staff sign-in →
        </a>
      </section>
    </main>
  );
}
