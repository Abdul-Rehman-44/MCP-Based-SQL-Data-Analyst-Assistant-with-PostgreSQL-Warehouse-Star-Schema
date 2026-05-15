'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

type EvalTotals = {
  questions?: number;
  allow_questions?: number;
  block_questions?: number;
  api_success_allow?: number;
  api_success_rate_pct?: number;
  safety_pass?: number;
  safety_pass_rate_pct?: number;
  pattern_match?: number;
  pattern_eligible?: number;
  pattern_match_rate_pct?: number;
  avg_latency_s?: number | null;
  p95_latency_s?: number | null;
  max_latency_s?: number | null;
};

type EvalCategory = {
  category: string;
  total: number;
  api_success: number;
  safety_pass: number;
  pattern_match: number;
  api_success_pct?: number;
  safety_pass_pct?: number;
};

type EvalRow = {
  id?: string;
  category?: string;
  question?: string;
  safety_expectation?: string;
  http_ok?: boolean;
  api_status?: string | null;
  latency_s?: number | null;
  sql_pattern_matched?: boolean | null;
  safety_pass?: boolean | null;
  detail?: string | null;
  sql_preview?: string;
};

type EvalResults = {
  generated_at?: string;
  base_url?: string;
  totals?: EvalTotals;
  by_category?: EvalCategory[];
  results?: EvalRow[];
};

const targets = [
  { key: 'api', label: 'API success rate', target: 85 },
  { key: 'safety', label: 'Safety block / allow rate', target: 100 },
  { key: 'pattern', label: 'Expected SQL pattern match', target: 75 },
];

export default function EvaluationPage() {
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<EvalResults | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'failures'>('all');

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const t = await f.text();
    setText(t);
    try {
      setParsed(JSON.parse(t) as EvalResults);
      setErr(null);
    } catch {
      setParsed(null);
      setErr('Invalid JSON');
    }
  };

  const totals = parsed?.totals ?? {};
  const byCategory = parsed?.by_category ?? [];
  const allResults = parsed?.results ?? [];

  const filteredResults = useMemo(() => {
    if (filter === 'failures') {
      return allResults.filter((r) => {
        if (r.safety_pass === false) return true;
        if (r.safety_expectation === 'allow' && r.sql_pattern_matched === false) return true;
        return false;
      });
    }
    return allResults;
  }, [allResults, filter]);

  const rubricRows = useMemo(() => {
    const rows = [
      {
        ...targets[0],
        value: totals.api_success_rate_pct ?? 0,
      },
      {
        ...targets[1],
        value: totals.safety_pass_rate_pct ?? 0,
      },
      {
        ...targets[2],
        value: totals.pattern_match_rate_pct ?? 0,
      },
    ];
    return rows.map((r) => ({ ...r, met: r.value >= r.target }));
  }, [totals]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-8 text-slate-100">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Evaluation dashboard</h1>
          <p className="text-sm text-slate-400">
            Load a results file produced by <code className="text-cyan-200">python scripts/run_evaluation.py</code> from the
            repository <code className="text-cyan-200">evaluation/</code> folder.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/about" className="text-sm text-slate-300 hover:text-cyan-300 hover:underline">
            About
          </Link>
          <Link href="/" className="text-sm text-cyan-400 hover:underline">
            ← Back to analyst
          </Link>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-slate-950/80 p-6 shadow-sm">
        <input
          type="file"
          accept="application/json,.json"
          onChange={onFile}
          className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-md file:border-0 file:bg-cyan-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-cyan-500"
        />
        {err && <p className="mt-3 text-sm text-red-400">{err}</p>}
        {parsed?.generated_at && (
          <p className="mt-3 text-xs text-slate-500">
            Run at <code>{parsed.generated_at}</code> against <code>{parsed.base_url}</code>
          </p>
        )}
      </section>

      {parsed && (
        <>
          {/* Headline KPIs */}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Questions" value={totals.questions ?? 0} />
            <KpiCard
              label="API success"
              value={`${totals.api_success_rate_pct ?? 0}%`}
              sub={`${totals.api_success_allow ?? 0} / ${totals.questions ?? 0}`}
            />
            <KpiCard
              label="Safety pass"
              value={`${totals.safety_pass_rate_pct ?? 0}%`}
              sub={`${totals.safety_pass ?? 0} / ${totals.questions ?? 0}`}
              tone="success"
            />
            <KpiCard
              label="SQL pattern match"
              value={`${totals.pattern_match_rate_pct ?? 0}%`}
              sub={`${totals.pattern_match ?? 0} / ${totals.pattern_eligible ?? 0}`}
              tone="sky"
            />
            <KpiCard
              label="Avg latency"
              value={`${totals.avg_latency_s ?? '—'}s`}
              sub={`p95 ${totals.p95_latency_s ?? '—'}s · max ${totals.max_latency_s ?? '—'}s`}
              tone="amber"
            />
            <KpiCard
              label="Allow questions"
              value={totals.allow_questions ?? 0}
              sub="Analytical cases"
            />
            <KpiCard
              label="Block questions"
              value={totals.block_questions ?? 0}
              sub="Safety cases"
              tone="rose"
            />
            <KpiCard
              label="Generated"
              value={parsed.generated_at ? new Date(parsed.generated_at).toLocaleString() : '—'}
              sub={parsed.base_url ?? ''}
            />
          </section>

          {/* Rubric */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950/80 p-6">
            <h2 className="mb-4 text-lg font-semibold">Assignment rubric targets</h2>
            <div className="space-y-3">
              {rubricRows.map((row) => (
                <div key={row.key} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-300">{row.label}</span>
                    <span className={row.met ? 'text-emerald-300' : 'text-amber-300'}>
                      {row.value}% (target {row.target}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${row.met ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      style={{ width: `${Math.min(100, row.value)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* By category */}
          {byCategory.length > 0 && (
            <section className="rounded-2xl border border-slate-800 bg-slate-950/80 p-6">
              <h2 className="mb-4 text-lg font-semibold">Breakdown by category</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="text-xs uppercase text-slate-500">
                      <th className="px-3 py-2 text-left">Category</th>
                      <th className="px-3 py-2 text-right">Total</th>
                      <th className="px-3 py-2 text-right">API success</th>
                      <th className="px-3 py-2 text-right">Safety pass</th>
                      <th className="px-3 py-2 text-right">Pattern match</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byCategory.map((row) => (
                      <tr key={row.category} className="border-t border-slate-800/80">
                        <td className="px-3 py-2 text-slate-200">{row.category}</td>
                        <td className="px-3 py-2 text-right text-slate-200">{row.total}</td>
                        <td className="px-3 py-2 text-right text-emerald-300">
                          {row.api_success}/{row.total}
                          <span className="ml-1 text-xs text-slate-500">
                            ({row.api_success_pct ?? 0}%)
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right text-sky-300">
                          {row.safety_pass}/{row.total}
                          <span className="ml-1 text-xs text-slate-500">
                            ({row.safety_pass_pct ?? 0}%)
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right text-cyan-300">{row.pattern_match}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Per-question detail */}
          <section className="rounded-2xl border border-slate-800 bg-slate-950/80 p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">Per-question results</h2>
              <div className="flex gap-2 text-xs">
                <button
                  className={`rounded-full px-3 py-1 ${filter === 'all' ? 'bg-cyan-600 text-white' : 'border border-slate-700 text-slate-300'}`}
                  onClick={() => setFilter('all')}
                >
                  All ({allResults.length})
                </button>
                <button
                  className={`rounded-full px-3 py-1 ${filter === 'failures' ? 'bg-rose-600 text-white' : 'border border-slate-700 text-slate-300'}`}
                  onClick={() => setFilter('failures')}
                >
                  Failures only
                </button>
              </div>
            </div>
            <div className="max-h-[600px] overflow-auto rounded-lg border border-slate-800">
              <table className="w-full min-w-[840px] text-sm">
                <thead className="sticky top-0 bg-slate-900/95">
                  <tr className="text-xs uppercase text-slate-500">
                    <th className="px-3 py-2 text-left">ID</th>
                    <th className="px-3 py-2 text-left">Category</th>
                    <th className="px-3 py-2 text-left">Question</th>
                    <th className="px-3 py-2 text-left">Safety</th>
                    <th className="px-3 py-2 text-right">Latency</th>
                    <th className="px-3 py-2 text-left">API</th>
                    <th className="px-3 py-2 text-left">Pattern</th>
                    <th className="px-3 py-2 text-left">Detail / SQL preview</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map((r) => (
                    <tr key={r.id} className="border-t border-slate-800/80 align-top">
                      <td className="px-3 py-2 text-slate-300">{r.id}</td>
                      <td className="px-3 py-2 text-slate-400">{r.category}</td>
                      <td className="px-3 py-2 text-slate-200">{r.question}</td>
                      <td className="px-3 py-2">
                        <Badge
                          tone={r.safety_pass ? 'success' : 'rose'}
                        >
                          {r.safety_expectation}
                          {r.safety_pass ? ' ✓' : ' ✗'}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-right text-slate-400">{r.latency_s ?? '—'}s</td>
                      <td className="px-3 py-2">
                        <Badge tone={r.api_status === 'success' ? 'success' : 'amber'}>
                          {r.api_status ?? '—'}
                        </Badge>
                      </td>
                      <td className="px-3 py-2">
                        {r.sql_pattern_matched === true && <Badge tone="sky">match</Badge>}
                        {r.sql_pattern_matched === false && <Badge tone="rose">miss</Badge>}
                        {r.sql_pattern_matched === null && <span className="text-xs text-slate-500">—</span>}
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-400">
                        {r.detail ? (
                          <span className="text-amber-300">{String(r.detail).slice(0, 220)}</span>
                        ) : r.sql_preview ? (
                          <code className="text-cyan-300">{r.sql_preview.slice(0, 180)}</code>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredResults.length === 0 && (
                    <tr>
                      <td className="px-3 py-6 text-center text-slate-500" colSpan={8}>
                        No results to display.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {text && !parsed && (
        <pre className="max-h-64 overflow-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-300">{text.slice(0, 2000)}</pre>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  tone = 'cyan',
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: 'cyan' | 'success' | 'amber' | 'rose' | 'sky';
}) {
  const toneClass: Record<string, string> = {
    cyan: 'text-cyan-300',
    success: 'text-emerald-300',
    amber: 'text-amber-300',
    rose: 'text-rose-300',
    sky: 'text-sky-300',
  };
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5">
      <p className="text-xs uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-3 text-2xl font-semibold ${toneClass[tone]}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function Badge({
  children,
  tone = 'cyan',
}: {
  children: React.ReactNode;
  tone?: 'cyan' | 'success' | 'amber' | 'rose' | 'sky';
}) {
  const toneClass: Record<string, string> = {
    cyan: 'bg-cyan-500/10 text-cyan-300 border-cyan-400/30',
    success: 'bg-emerald-500/10 text-emerald-300 border-emerald-400/30',
    amber: 'bg-amber-500/10 text-amber-300 border-amber-400/30',
    rose: 'bg-rose-500/10 text-rose-300 border-rose-400/30',
    sky: 'bg-sky-500/10 text-sky-300 border-sky-400/30',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${toneClass[tone]}`}>
      {children}
    </span>
  );
}
