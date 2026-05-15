'use client';

import { useEffect } from 'react';

export default function Error({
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
    <div className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center rounded-[2rem] border border-rose-500/20 bg-rose-950/20 px-8 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-rose-300">Section error</p>
      <h2 className="mt-3 text-xl font-semibold text-white">We couldn&apos;t render this view</h2>
      <p className="mt-2 text-sm text-slate-400">{error.message || 'Unknown error'}</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-8 rounded-full bg-white/10 px-6 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/15"
      >
        Retry
      </button>
    </div>
  );
}
