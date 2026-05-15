import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About — Retail Data Analyst',
  description:
    'GEN-AI Assignment 3: MCP-based SQL analyst, PostgreSQL star schema, semantic layer, and governed read-only analytics.',
};

const TEAM = [
  { name: 'Abdul Rehman', role: 'Semantic layer, prompts & LLM pipeline' },
  { name: 'Faiq Fawad', role: 'Data warehouse & PostgreSQL' },
  { name: 'Eman Sarfraz', role: 'Frontend UX, evaluation & documentation' },
  { name: 'Ahmad Yasin', role: 'Architecture, API & MCP integration' },
] as const;

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-br from-cyan-500/20 via-transparent to-fuchsia-500/15 blur-3xl" />
      <header className="relative border-b border-white/10 bg-slate-950/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300/90">GEN-AI · Advanced AI Applications</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Retail Data Analyst</h1>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              Assignment 3 deliverable: an MCP-governed natural-language analyst on a Kimball-style PostgreSQL warehouse with semantic
              metrics, read-only execution, audit logging, and evaluation tooling.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-cyan-200 shadow-sm transition hover:border-cyan-400/40 hover:bg-cyan-500/10"
          >
            ← Back to dashboard
          </Link>
        </div>
      </header>

      <main className="relative mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <section className="rounded-[1.75rem] border border-white/10 bg-slate-900/80 p-8 shadow-2xl shadow-slate-950/40 backdrop-blur-xl animate-fade-in">
          <h2 className="text-lg font-semibold text-white">What this product does</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
            <li>Answers business questions in plain English with deterministic, semantic-aware SQL.</li>
            <li>Validates every statement (SELECT/WITH only, no DDL/DML, time scope on sales facts, PII restrictions).</li>
            <li>Executes through a read-only PostgreSQL role with timeouts and row limits.</li>
            <li>Explains results, assumptions, and chart recommendations for stakeholders.</li>
            <li>Ships with a 50-question evaluation bank and dashboard for rubric-style scoring.</li>
          </ul>
        </section>

        <section className="rounded-[1.75rem] border border-white/10 bg-slate-900/80 p-8 shadow-2xl shadow-slate-950/40 backdrop-blur-xl animate-fade-in">
          <h2 className="text-lg font-semibold text-white">Team</h2>
          <p className="mt-2 text-sm text-slate-400">
            Built as a group project for <span className="text-slate-200">GEN-AI / Advanced AI Applications</span> — Assignment 3.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {TEAM.map((m) => (
              <div
                key={m.name}
                className="rounded-2xl border border-white/10 bg-slate-950/70 p-5 transition hover:border-cyan-500/30 hover:shadow-lg hover:shadow-cyan-500/5"
              >
                <p className="text-base font-semibold text-white">{m.name}</p>
                <p className="mt-1 text-sm text-cyan-200/90">{m.role}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-dashed border-white/15 bg-slate-900/40 p-8 text-sm text-slate-400">
          <p>
            <span className="font-semibold text-slate-200">Repository:</span> PostgreSQL scripts, FastAPI backend, FastMCP server, Next.js
            UI, semantic YAML, evaluation runner, and report scaffold under <code className="text-cyan-300">docs/</code>.
          </p>
          <p className="mt-3">
            <Link href="/evaluation" className="font-semibold text-cyan-400 hover:underline">
              Open evaluation dashboard
            </Link>
          </p>
        </section>
      </main>

      <footer className="border-t border-white/10 py-8 text-center text-xs text-slate-500">
        Retail Data Analyst · Assignment 3 · {new Date().getFullYear()}
      </footer>
    </div>
  );
}
