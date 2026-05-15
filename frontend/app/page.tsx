/**
 * GEN-AI Assignment 3 — Retail Data Analyst
 * Next.js Frontend — Professional Analytics Dashboard
 * File: app/page.tsx
 */

'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import QueryHistory from '@/components/QueryHistory';
import MetricsPanel from '@/components/MetricsPanel';
import SchemaExplorer from '@/components/SchemaExplorer';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import ConnectionBanner from '@/components/dashboard/ConnectionBanner';
import { apiFetch, API_BASE_URL } from '@/lib/api';

/** Client-only: Recharts + html2canvas/jspdf must not run in the SSR chunk graph (avoids dev `__webpack_require__` / Flight errors). */
const QueryExecutor = dynamic(() => import('@/components/QueryExecutor'), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/60 text-sm text-slate-400">
      Loading query workspace…
    </div>
  ),
});

const AnalysisSection = dynamic(() => import('@/components/dashboard/AnalysisSection'), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" aria-hidden />
  ),
});

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('query');
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [summaryData, setSummaryData] = useState<any>(null);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await apiFetch('/api/health', { timeout: 5000 });
        if (!res.ok) {
          setConnectionError(`Health check failed with status ${res.status}`);
          setIsConnected(false);
        } else {
          setIsConnected(true);
          setConnectionError(null);
          // Only fetch summary if healthy
          fetchSummary();
        }
      } catch (error) {
        let message = 'Unable to reach backend';
        if (error instanceof Error) {
          message = error.name === 'AbortError'
            ? 'Health check timed out after 5 seconds'
            : error.message;
        }
        setConnectionError(message);
        setIsConnected(false);
      } finally {
        setLoading(false);
      }
    };

    const fetchSummary = async () => {
      try {
        const res = await apiFetch('/api/dashboard/summary', { timeout: 30000 });
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'success') {
            setSummaryData(data.data);
          }
        }
      } catch (error) {
        console.error('Failed to fetch dashboard summary:', error);
      }
    };

    checkHealth();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-slate-100">
        <div className="w-full max-w-3xl space-y-6 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-xl bg-gradient-to-br from-cyan-400/40 to-sky-500/20" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-40 animate-pulse rounded-full bg-slate-800" />
              <div className="h-3 w-64 max-w-full animate-pulse rounded-full bg-slate-800/80" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl border border-white/5 bg-slate-900/60 p-4 shadow-inner shadow-black/30"
              >
                <div className="h-2 w-24 animate-pulse rounded-full bg-slate-800" />
                <div className="mt-4 h-8 w-32 animate-pulse rounded-lg bg-slate-800/90" />
                <div className="mt-3 h-2 w-20 animate-pulse rounded-full bg-slate-800/70" />
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-slate-400">Connecting to the Retail Analytics platform…</p>
        </div>
      </div>
    );
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M+';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-gradient-to-br from-cyan-500/25 via-sky-500/10 to-transparent blur-3xl" />
        <div className="pointer-events-none absolute -left-20 top-20 h-72 w-72 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-64 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" />

        <DashboardHeader isConnected={isConnected} />

        <main className="relative max-w-7xl mx-auto px-4 pb-16 pt-10 sm:px-6 lg:px-8">
          {!isConnected && (
            <ConnectionBanner apiBaseUrl={API_BASE_URL} errorMessage={connectionError} />
          )}

          <section className="animate-fade-in rounded-[2rem] border border-white/10 bg-slate-900/95 p-8 shadow-2xl shadow-slate-950/40 backdrop-blur-xl">
            <div className="grid gap-10 lg:grid-cols-[1.75fr_1fr] xl:gap-12">
              <div className="space-y-6">
                <span className="inline-flex items-center rounded-full border border-cyan-400/20 bg-cyan-300/10 px-4 py-1 text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200 shadow-sm shadow-cyan-500/10">
                  Retail Intelligence
                </span>
                <div className="space-y-4">
                  <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                    Retail analytics designed for enterprise teams.
                  </h1>
                  <p className="max-w-3xl text-base leading-8 text-slate-300">
                    Convert natural language into secure SQL, surface actionable insights, and explore your retail data warehouse with confidence.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 transition hover:-translate-y-1 hover:border-cyan-400/20">
                    <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Sales rows</p>
                    <p className="mt-4 text-3xl font-semibold text-white">
                      {summaryData ? formatNumber(summaryData.summary.sales_rows) : '...'}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">Fact table volume</p>
                  </div>
                  <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 transition hover:-translate-y-1 hover:border-fuchsia-400/20">
                    <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Store locations</p>
                    <p className="mt-4 text-3xl font-semibold text-white">
                      {summaryData ? summaryData.summary.store_count : '...'}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">Regional presence</p>
                  </div>
                  <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 transition hover:-translate-y-1 hover:border-violet-400/20">
                    <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Products</p>
                    <p className="mt-4 text-3xl font-semibold text-white">
                      {summaryData ? formatNumber(summaryData.summary.product_count) : '...'}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">SKU catalog</p>
                  </div>
                  <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 transition hover:-translate-y-1 hover:border-emerald-400/20">
                    <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Customers</p>
                    <p className="mt-4 text-3xl font-semibold text-white">
                      {summaryData ? formatNumber(summaryData.summary.customer_count) : '...'}
                    </p>
                    <p className="mt-2 text-sm text-slate-500">Analytics ready</p>
                  </div>
                </div>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-slate-800/80 p-6 shadow-xl shadow-slate-950/25">
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-300">Live insight</p>
                      <h2 className="mt-2 text-2xl font-semibold text-white">Interactive business intelligence</h2>
                    </div>
                    <div className="rounded-3xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 text-center">
                      <span className="block">SQL</span>
                      <span className="block">+ AI</span>
                    </div>
                  </div>
                  <p className="text-slate-400">Generate queries, verify results, and review performance metrics with a single secure platform.</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/80 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Query speed</p>
                      <p className="mt-3 text-xl font-semibold text-white"><span className="text-cyan-300">Fast</span></p>
                    </div>
                    <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/80 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Security</p>
                      <p className="mt-3 text-xl font-semibold text-white">Read-only</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-10 rounded-[2rem] border border-slate-800 bg-slate-950/95 p-6 shadow-2xl shadow-slate-950/10">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-5 gap-2 rounded-full bg-slate-900/80 p-1">
                <TabsTrigger value="query" className="text-slate-200">Query Builder</TabsTrigger>
                <TabsTrigger value="history" className="text-slate-200">History</TabsTrigger>
                <TabsTrigger value="metrics" className="text-slate-200">Metrics</TabsTrigger>
                <TabsTrigger value="schema" className="text-slate-200">Schema Explorer</TabsTrigger>
                <TabsTrigger value="analysis" className="text-slate-200">Analysis</TabsTrigger>
              </TabsList>

              <TabsContent value="query" className="space-y-4">
                <Card className="border border-slate-800 bg-slate-950/95 shadow-xl shadow-slate-950/40">
                  <CardHeader>
                    <CardTitle className="text-slate-100">SQL Query Workspace</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <QueryExecutor />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="history" className="space-y-4">
                <QueryHistory />
              </TabsContent>

              <TabsContent value="metrics" className="space-y-4">
                <MetricsPanel />
              </TabsContent>

              <TabsContent value="schema" className="space-y-4">
                <SchemaExplorer />
              </TabsContent>

              <TabsContent value="analysis" className="space-y-4">
                <AnalysisSection data={summaryData?.charts} />
              </TabsContent>
            </Tabs>
          </section>
        </main>
      </div>

      <footer className="border-t border-white/10 bg-slate-950/90 py-10 text-slate-400">
        <div className="mx-auto max-w-7xl space-y-6 px-4 text-center sm:px-6 lg:px-8">
          <p className="text-sm text-slate-300">
            Retail Data Analyst — Enterprise analytics on PostgreSQL · FastAPI · Next.js · MCP
          </p>
          <p className="text-xs leading-relaxed text-slate-500">
            <span className="font-semibold text-slate-400">Team — Assignment 3:</span>{' '}
            Abdul Rehman · Faiq Fawad · Eman Sarfraz · Ahmad Yasin
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
            <Link href="/about" className="text-cyan-400 transition hover:text-cyan-300 hover:underline">
              About & credits
            </Link>
            <span className="hidden text-slate-600 sm:inline">|</span>
            <Link href="/evaluation" className="text-cyan-400 transition hover:text-cyan-300 hover:underline">
              Evaluation dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
