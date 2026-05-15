'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-rose-300/90">Something went wrong</p>
          <h1 className="mt-4 text-2xl font-semibold text-white">Retail Data Analyst</h1>
          <p className="mt-3 text-sm text-slate-400">
            An unexpected error occurred. You can retry or return to the dashboard.
          </p>
          {error?.message && (
            <pre className="mt-6 max-h-40 w-full overflow-auto rounded-xl border border-white/10 bg-slate-900/80 p-4 text-left text-xs text-rose-200/90">
              {error.message}
            </pre>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-full bg-gradient-to-r from-cyan-500 to-sky-500 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/25 transition hover:opacity-95"
            >
              Try again
            </button>
            <a
              href="/"
              className="rounded-full border border-white/15 px-6 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5"
            >
              Go home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
