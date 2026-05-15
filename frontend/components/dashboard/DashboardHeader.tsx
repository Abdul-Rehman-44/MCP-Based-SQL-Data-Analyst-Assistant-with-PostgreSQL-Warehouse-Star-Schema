import Link from 'next/link';
import { BarChart3, ClipboardList, Home, Info } from 'lucide-react';

type DashboardHeaderProps = {
  isConnected: boolean;
};

const navLink =
  'rounded-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 transition hover:bg-white/5 hover:text-cyan-200';

export default function DashboardHeader({ isConnected }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl shadow-sm shadow-slate-950/30">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="space-y-3">
          <div className="inline-flex items-center rounded-full border border-slate-700 bg-slate-900/80 px-4 py-1 text-xs uppercase tracking-[0.3em] text-slate-300 shadow-sm shadow-slate-950/10">
            Enterprise Retail Intelligence
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Retail Analytics</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Secure SQL insights, visual intelligence, and warehouse exploration for industry-grade teams.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:items-end">
          <nav className="flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-slate-900/60 p-1.5 shadow-inner shadow-black/20">
            <Link href="/" className={`${navLink} inline-flex items-center gap-1.5`}>
              <Home className="h-3.5 w-3.5 opacity-80" aria-hidden />
              Home
            </Link>
            <Link href="/evaluation" className={`${navLink} inline-flex items-center gap-1.5`}>
              <ClipboardList className="h-3.5 w-3.5 opacity-80" aria-hidden />
              Evaluation
            </Link>
            <Link href="/about" className={`${navLink} inline-flex items-center gap-1.5`}>
              <Info className="h-3.5 w-3.5 opacity-80" aria-hidden />
              About
            </Link>
          </nav>

          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="rounded-full bg-slate-900/80 px-4 py-2 text-sm font-semibold text-slate-200 ring-1 ring-slate-700/60 shadow-sm shadow-slate-950/10">
              <span className={`mr-2 inline-flex h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-emerald-400' : 'bg-rose-400'}`} />
              {isConnected ? 'API connected' : 'API offline'}
            </div>
            <div className="inline-flex items-center gap-2 rounded-3xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/25">
              <BarChart3 className="h-4 w-4" aria-hidden />
              <span>SQL + AI workspace</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
