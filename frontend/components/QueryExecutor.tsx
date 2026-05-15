'use client';

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiFetch } from '@/lib/api';
import type { QueryResult } from '@/lib/types';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileText, Mic, MicOff, Printer, Search, Sparkles } from 'lucide-react';
import PakistanMap from './PakistanMap';

const workflowSteps = [
  'User asks a business question',
  'LLM client detects database context',
  'Generate SQL from English',
  'Validate SQL',
  'Run read-only query',
  'Explain result',
  'Suggest optional chart',
  'Show final answer',
];

const chartPalette = ['#2563eb', '#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

/** FastAPI may return `detail` as a string or as a validation error array. */
function formatApiDetail(detail: unknown, fallback: string): string {
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && 'msg' in item) {
          return String((item as { msg?: string }).msg);
        }
        return JSON.stringify(item);
      })
      .filter(Boolean);
    if (parts.length) return parts.join('; ');
  }
  return fallback;
}

function formatChartValue(value: unknown) {
  if (typeof value === 'number') {
    return value.toLocaleString();
  }
  if (value === null || value === undefined) {
    return '-';
  }
  return String(value);
}

/** Recharts needs finite numbers; API / DB may send numeric strings. */
function coerceChartNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (typeof value === 'string') {
    const t = value.trim().replace(/,/g, '');
    if (t === '') return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function resolveChartSeries(
  chartSeriesApi: string[] | undefined,
  chartData: Array<Record<string, unknown>> | undefined,
): string[] {
  if (!chartData?.length) {
    return ['value'];
  }
  const sample = chartData[0];
  const rowKeys = Object.keys(sample).filter((k) => k !== 'name');

  const fromApi = (chartSeriesApi ?? []).filter((k) => k in sample && k !== 'name');
  if (fromApi.length > 0) {
    return fromApi;
  }

  const numericKeys = rowKeys.filter((k) => chartData.some((row) => coerceChartNumber(row[k]) !== null));
  if (numericKeys.length > 0) {
    return numericKeys;
  }
  if ('value' in sample) {
    return ['value'];
  }
  return rowKeys.length > 0 ? [rowKeys[0]] : ['value'];
}

function normalizeChartRows(
  chartData: Array<Record<string, unknown>>,
  seriesKeys: string[],
): Array<Record<string, string | number>> {
  return chartData.map((row, idx) => {
    const nameRaw = row.name ?? row.group_value;
    const name =
      nameRaw != null && String(nameRaw).trim() !== ''
        ? String(nameRaw)
        : `Item ${idx + 1}`;
    const out: Record<string, string | number> = { name };
    for (const key of seriesKeys) {
      out[key] = coerceChartNumber(row[key]) ?? 0;
    }
    return out;
  });
}

const chartTooltipStyles = {
  background: '#0f172a',
  border: '1px solid #334155',
  borderRadius: 12,
  color: '#e2e8f0',
} as const;

function isCountLikeSeries(seriesName: string) {
  return /count|units_sold/i.test(seriesName);
}

const suggestedQuestions = [
  "Compare the net sales across different regions.",
  "What is the total net sales and profit for the entire company?",
  "Show me the monthly trend of net sales for the year 2024.",
  "Which are the top 5 stores by total revenue?",
  "Rank all product categories by units sold.",
  "What is the return rate for each product category?",
  "What is the average order value for each loyalty tier?",
  "Which stores have the highest stockout rate?",
  "Show me the top 5 product subcategories with the highest refund amounts.",
  "Which payment method is most frequently used by customers?"
];

type LastAskContext = {
  question: string;
  sql: string;
  explanation: string;
};

type ToastState = { message: string; variant: 'success' | 'error' | 'info' } | null;

export default function QueryExecutor() {
  const reportRef = useRef<HTMLDivElement>(null);
  const lastAskRef = useRef<LastAskContext | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [useFollowUpContext, setUseFollowUpContext] = useState(true);
  const [question, setQuestion] = useState('Compare the net sales across different regions.');
  const [generatedSql, setGeneratedSql] = useState('');
  const [explanation, setExplanation] = useState('');
  const [chartRecommendation, setChartRecommendation] = useState('');
  const [chartView, setChartView] = useState<'bar' | 'line' | 'pie'>('bar');
  const [results, setResults] = useState<QueryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const startVoiceRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setToast({
        variant: 'info',
        message: 'Voice input is not supported in this browser. Try Chrome or Edge.',
      });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setQuestion(transcript);
    };

    recognition.start();
  };
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const handleCopySql = () => {
    navigator.clipboard.writeText(generatedSql);
    setCopied(true);
    setToast({ variant: 'success', message: 'SQL copied to clipboard' });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSuggestedClick = (q: string) => {
    setQuestion(q);
    // Optionally auto-execute? Let's just set it for now.
  };

  const chartSeries = useMemo(
    () => resolveChartSeries(results?.chart_series, results?.chart_data as Array<Record<string, unknown>> | undefined),
    [results?.chart_series, results?.chart_data],
  );

  const chartDataForCharts = useMemo(
    () =>
      normalizeChartRows(
        (results?.chart_data as Array<Record<string, unknown>> | undefined) ?? [],
        chartSeries,
      ),
    [results?.chart_data, chartSeries],
  );

  const hasMultiMetricSeries = chartSeries.length > 1;
  const categoryCount = results?.chart_data?.length ?? 0;
  const hasInsufficientGroupsForComparison = hasMultiMetricSeries && categoryCount < 2;

  const handleExecute = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResults(null);
    setGeneratedSql('');
    setExplanation('');
    setChartRecommendation('');
    setChartView('bar');

    try {
      const payload: Record<string, unknown> = { question };
      if (useFollowUpContext && lastAskRef.current) {
        const prev = lastAskRef.current;
        payload.conversation_context = {
          previous_question: prev.question.slice(0, 1200),
          previous_sql: prev.sql.slice(0, 4000),
          previous_answer_summary: prev.explanation.slice(0, 800),
        };
      }

      const askRes = await apiFetch('/api/query/ask', {
        method: 'POST',
        body: JSON.stringify(payload),
        timeout: 300000,
      });

      const askData = await askRes.json();
      if (!askRes.ok || askData.status !== 'success') {
        const fallback =
          !askRes.ok && askRes.status >= 500
            ? `Server error (HTTP ${askRes.status}). Check that PostgreSQL is reachable and the backend logs for details.`
            : !askRes.ok
              ? `Request failed (HTTP ${askRes.status}). Is the backend running at ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}?`
              : 'Could not generate a SQL query';
        setError(formatApiDetail(askData.detail, fallback));
        setLoading(false);
        return;
      }

      setGeneratedSql(askData.sql || '');
      setExplanation(askData.explanation || '');
      setChartRecommendation(askData.chart_recommendation || '');
      setResults({
        columns: askData.columns || [],
        rows: askData.rows || [],
        row_count: askData.row_count || 0,
        truncated: Boolean(askData.truncated),
        sql: askData.sql,
        question,
        explanation: askData.explanation,
        chart: askData.chart,
        chart_label: askData.chart_label,
        chart_recommendation: askData.chart_recommendation,
        chart_series: askData.chart_series || [],
        chart_data: askData.chart_data,
        follow_up: askData.follow_up,
        assumptions: askData.assumptions,
        recommendations: askData.recommendations,
        execution_time: askData.execution_time,
        group_by: askData.group_by,
      });

      lastAskRef.current = {
        question,
        sql: askData.sql || '',
        explanation: askData.explanation || '',
      };

      // Save to history
      const historyItem = {
        id: Date.now().toString(),
        question: question,
        timestamp: new Date().toLocaleString(),
        sql: askData.sql,
        execution_time: askData.execution_time,
      };
      const existingHistory = JSON.parse(localStorage.getItem('query_history') || '[]');
      const newHistory = [historyItem, ...existingHistory].slice(0, 50); // Keep last 50
      localStorage.setItem('query_history', JSON.stringify(newHistory));
      setToast({ variant: 'success', message: 'Analysis complete — results below' });
    } catch (err: any) {
      setError(err.message);
      setToast({ variant: 'error', message: err.message || 'Request failed' });
    } finally {
      setLoading(false);
    }
  }, [question, useFollowUpContext]);

  const downloadCsv = () => {
    if (!results || !results.rows.length) return;
    
    const headers = results.columns.join(',');
    const rows = results.rows.map(row => 
      results.columns.map(col => `"${String(row[col] || '').replace(/"/g, '""')}"`).join(',')
    );
    
    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `retail_report_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadPdf = async () => {
    if (!results) return;
    
    setLoading(true);
    try {
      const reportContainer = document.createElement('div');
      reportContainer.style.width = '900px'; // Slightly wider for table clarity
      reportContainer.style.padding = '50px';
      reportContainer.style.background = '#ffffff';
      reportContainer.style.color = '#000000';
      reportContainer.style.fontFamily = 'Inter, Arial, sans-serif';
      reportContainer.style.position = 'absolute';
      reportContainer.style.left = '-9999px';
      
      // Helper for table rows
      const tableRows = results.rows.map(row => `
        <tr>
          ${results.columns.map(col => `<td style="border: 1px solid #eee; padding: 8px; font-size: 11px;">${row[col] ?? '-'}</td>`).join('')}
        </tr>
      `).join('');

      reportContainer.innerHTML = `
        <div style="border-bottom: 4px solid #01411C; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: flex-end;">
          <div>
            <h1 style="margin: 0; color: #01411C; font-size: 32px; font-weight: 900; letter-spacing: -1.5px;">EXECUTIVE DATA INSIGHT</h1>
            <p style="margin: 5px 0 0 0; color: #666; font-size: 13px; font-weight: bold; text-transform: uppercase; letter-spacing: 3px;">Retail Analytics Warehouse • Official Report</p>
          </div>
          <div style="text-align: right; color: #999; font-size: 10px;">
            DATE: ${new Date().toLocaleDateString()}<br/>
            TIME: ${new Date().toLocaleTimeString()}
          </div>
        </div>

        <!-- 1. English Question -->
        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 14px; text-transform: uppercase; color: #01411C; margin-bottom: 10px;">Objective (English Question)</h2>
          <p style="font-size: 20px; font-weight: 800; color: #111; margin: 0; background: #f0fdf4; padding: 15px; border-radius: 8px;">"${question}"</p>
        </div>

        <!-- 2. SQL CODE -->
        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 14px; text-transform: uppercase; color: #01411C; margin-bottom: 10px;">Technical Logic (SQL CODE)</h2>
          <pre style="background: #111; padding: 20px; border-radius: 12px; font-size: 11px; color: #10b981; overflow: hidden; white-space: pre-wrap; font-family: monospace;">${generatedSql}</pre>
        </div>

        <!-- 3. Chart -->
        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 14px; text-transform: uppercase; color: #01411C; margin-bottom: 10px;">Visual Analysis (Chart)</h2>
          <div id="chart-clone-area" style="border: 1px solid #eee; border-radius: 12px; padding: 30px; background: #fafafa; min-height: 200px;"></div>
        </div>

        <!-- 4. Result (Table) -->
        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 14px; text-transform: uppercase; color: #01411C; margin-bottom: 10px;">Detailed Data (Result Table)</h2>
          <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
            <thead style="background: #f1f5f9;">
              <tr>
                ${results.columns.map(col => `<th style="border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; color: #01411C;">${col}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>
        </div>

        <!-- 5. Final Answer -->
        <div style="margin-bottom: 30px;">
          <h2 style="font-size: 14px; text-transform: uppercase; color: #01411C; margin-bottom: 10px;">Business Interpretation (Final Answer)</h2>
          <div style="background: #01411C08; border: 2px solid #01411C22; border-radius: 12px; padding: 25px; font-size: 16px; line-height: 1.7; color: #1a202c; font-weight: 500;">
            ${explanation}
          </div>
        </div>

        <!-- 6. Recommendations & Assumptions -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 40px;">
          <div style="background: #fdf2f2; border: 1px solid #feb2b2; border-radius: 12px; padding: 20px;">
            <h3 style="font-size: 12px; text-transform: uppercase; color: #c53030; margin-top: 0; margin-bottom: 10px;">📋 Assumptions</h3>
            <p style="font-size: 13px; color: #742a2a; margin: 0; white-space: pre-line;">${results.assumptions || 'Standard retail logic applied.'}</p>
          </div>
          <div style="background: #ebf8ff; border: 1px solid #bee3f8; border-radius: 12px; padding: 20px;">
            <h3 style="font-size: 12px; text-transform: uppercase; color: #2b6cb0; margin-top: 0; margin-bottom: 10px;">🎯 Strategic Recommendations</h3>
            <p style="font-size: 13px; color: #2c5282; margin: 0; white-space: pre-line;">${results.recommendations || 'Further deep-dive into regional specifics recommended.'}</p>
          </div>
        </div>

        <div style="text-align: center; color: #bbb; font-size: 10px; border-top: 1px solid #eee; padding-top: 20px;">
          Retail Data Analyst AI System • Authorized Internal Access Only • Page 1 of 1
        </div>
      `;
      
      document.body.appendChild(reportContainer);

      // Clone visual
      const visualArea = reportRef.current?.querySelector('.recharts-wrapper') || reportRef.current?.querySelector('svg');
      if (visualArea) {
        const clone = visualArea.cloneNode(true) as HTMLElement;
        clone.style.width = '100%';
        clone.style.height = 'auto';
        reportContainer.querySelector('#chart-clone-area')?.appendChild(clone);
      }

      const canvas = await html2canvas(reportContainer, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [canvas.width / 2, canvas.height / 2]
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 2, canvas.height / 2);
      pdf.save(`Executive_Analysis_Report.pdf`);
      
      document.body.removeChild(reportContainer);
    } catch (err) {
      console.error('PDF Generation failed:', err);
      setToast({ variant: 'error', message: 'Could not generate PDF. Try again or use CSV export.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 md:grid-cols-4 no-print">
        {workflowSteps.map((step, index) => (
          <div key={step} className="rounded-3xl border border-slate-800/60 bg-slate-950/90 p-4 text-xs shadow-sm shadow-slate-950/10 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-cyan-300 shadow-sm">
              {index + 1}
            </div>
            <p className="font-semibold text-slate-100">{step}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3 no-print">
        <label className="text-sm font-semibold text-slate-200">Suggested Questions</label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {suggestedQuestions.map((q) => (
            <button
              key={q}
              onClick={() => handleSuggestedClick(q)}
              className="rounded-2xl border border-slate-800 bg-slate-900/50 p-3 text-left text-xs text-slate-300 transition hover:border-cyan-500/50 hover:bg-slate-900 hover:text-cyan-300"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      <div className="no-print">
        <label className="text-sm font-semibold mb-2 block text-slate-200">Ask a business question in plain English</label>
        <div className="relative group">
          <Textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Example: What is total net sales by month?"
            rows={4}
            className="text-sm bg-slate-950/95 text-slate-100 border-slate-800 placeholder:text-slate-500 pr-12"
          />
          <button
            onClick={startVoiceRecognition}
            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full transition-all ${
              isListening 
                ? 'bg-red-500 text-white animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]' 
                : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-cyan-400'
            }`}
            title="Voice Search"
          >
            <Mic className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Only read-only analytics questions are supported. Do not ask to update, delete, insert, or change database data because this interface has no authority to modify the database.
        </p>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-400">
        <input
          type="checkbox"
          className="rounded border-slate-600"
          checked={useFollowUpContext}
          onChange={(e) => setUseFollowUpContext(e.target.checked)}
        />
        Include previous successful question as context (follow-up mode)
      </label>

      <Button
        onClick={handleExecute}
        disabled={loading}
        className="w-full bg-gradient-to-r from-cyan-500 to-sky-500 text-white shadow-lg shadow-cyan-500/20"
        size="lg"
      >
        {loading ? 'Analyzing business insight...' : 'Generate SQL and Results'}
      </Button>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {results && (
        <div className="flex flex-wrap gap-3 mb-4 no-print">
          <Button 
            onClick={downloadCsv} 
            variant="outline" 
            className="rounded-full border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <Download className="mr-2 h-4 w-4" /> Export to Excel
          </Button>
          <Button 
            onClick={downloadPdf} 
            disabled={loading}
            variant="outline" 
            className="rounded-full border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <Printer className="mr-2 h-4 w-4" /> {loading ? 'Generating...' : 'Download PDF Report'}
          </Button>
        </div>
      )}

      <div ref={reportRef} className="space-y-6">
        {generatedSql && (
        <div className="space-y-3 rounded-3xl border border-slate-200/20 bg-slate-950/95 p-5 text-slate-100 shadow-lg shadow-slate-950/20">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">Generated SQL</h3>
            <div className="flex items-center gap-2">
              {results?.execution_time !== undefined && (
                <span className="rounded-full bg-amber-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-amber-400 border border-amber-500/20">
                  ⏱ {results.execution_time}s
                </span>
              )}
              <button
                onClick={handleCopySql}
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.2em] transition ${
                  copied
                    ? 'bg-green-500/20 text-green-300'
                    : 'bg-slate-800 text-cyan-300 hover:bg-slate-700 cursor-pointer'
                }`}
                title="Copy SQL to clipboard"
              >
                {copied ? '✓ Copied' : '📋 Copy'}
              </button>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Generated</span>
            </div>
          </div>
          <pre className="overflow-x-auto rounded-2xl bg-slate-900 p-4 text-sm leading-6 text-slate-100">
            {generatedSql}
          </pre>
        </div>
      )}

      {chartRecommendation && (
        <div className="rounded-3xl border border-slate-800/60 bg-slate-950/95 p-4 text-sm text-slate-200 shadow-sm">
          <strong>Chart suggestion:</strong> {chartRecommendation}
        </div>
      )}

      {results && results.row_count === 0 && (
        <div
          className="rounded-3xl border border-amber-500/35 bg-amber-950/40 p-4 text-sm leading-relaxed text-amber-100 shadow-sm"
          role="status"
        >
          <p className="m-0">
            <strong className="text-amber-50">No chart — zero rows returned.</strong> The chart only renders when
            the query returns at least one row. Time filters use the latest <strong>sales fact</strong> date in the
            warehouse (not only the calendar dimension), so rolling windows overlap real data. If you still see
            empty results, run <code className="rounded bg-slate-900/80 px-1.5 py-0.5 text-xs text-cyan-200">warehouse_verification.sql</code> in PostgreSQL (checks 11–13) and reload facts with{' '}
            <code className="rounded bg-slate-900/80 px-1.5 py-0.5 text-xs text-cyan-200">warehouse_data_generation.sql</code>.
          </p>
        </div>
      )}

      {results?.chart_data && results.chart_data.length > 0 && (
        <div className="rounded-[1.75rem] border border-slate-800/60 bg-slate-950/95 p-5 shadow-xl shadow-slate-950/10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-100">Optional Chart</h3>
              <p className="text-sm text-slate-400">{results.chart_recommendation || 'A visual recommendation based on your query result.'}</p>
            </div>
            <div className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
              {results.chart_label || 'Chart'}
            </div>
          </div>

          <Tabs value={chartView} onValueChange={(value) => setChartView(value as 'bar' | 'line' | 'pie')}>
            <TabsList className="mt-4 rounded-full bg-slate-900/80 p-1">
              <TabsTrigger value="bar">Bar</TabsTrigger>
              <TabsTrigger value="line">Line</TabsTrigger>
              <TabsTrigger value="pie">Pie</TabsTrigger>
            </TabsList>

            <div className={`grid gap-6 ${results.group_by === 'region' ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
              {results.group_by === 'region' && (
                <div className="mt-6">
                  <PakistanMap
                    data={chartDataForCharts.map((d) => ({
                      name: d.name != null && d.name !== '' ? String(d.name) : 'Unknown',
                      value: (typeof d[chartSeries[0]] === 'number' ? d[chartSeries[0]] : Number(d[chartSeries[0]]) || 0) as number,
                    }))}
                    metricName={chartSeries[0]}
                  />
                </div>
              )}

              <div>
                {hasInsufficientGroupsForComparison && (
                  <p className="mt-4 text-sm text-slate-500">
                    Only one group was returned, so multi-metric comparison charts may be misleading. Check the results table for exact values.
                  </p>
                )}

                <TabsContent value="bar" className="mt-6">
              <div className="h-[280px] w-full min-h-[280px]">
                <ResponsiveContainer width="100%" height="100%" debounce={50}>
                  <BarChart data={chartDataForCharts} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      interval={0}
                      angle={-25}
                      textAnchor="end"
                      height={72}
                    />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} tickFormatter={(value) => formatChartValue(value)} />
                    <Tooltip contentStyle={chartTooltipStyles} labelStyle={{ color: '#e2e8f0' }} />
                    <Legend wrapperStyle={{ color: '#cbd5e1' }} />
                    {chartSeries.map((series, index) => (
                      <Bar key={series} dataKey={series} name={series} fill={chartPalette[index % chartPalette.length]} radius={[10, 10, 0, 0]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            <TabsContent value="line" className="mt-6">
              <div className="h-[280px] w-full min-h-[280px]">
                <ResponsiveContainer width="100%" height="100%" debounce={50}>
                  <LineChart data={chartDataForCharts} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      interval={0}
                      angle={-25}
                      textAnchor="end"
                      height={72}
                    />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} tickFormatter={(value) => formatChartValue(value)} />
                    <Tooltip contentStyle={chartTooltipStyles} labelStyle={{ color: '#e2e8f0' }} />
                    <Legend wrapperStyle={{ color: '#cbd5e1' }} />
                    {chartSeries.map((series, index) => (
                      <Line key={series} type="monotone" dataKey={series} stroke={chartPalette[index % chartPalette.length]} strokeWidth={3} dot={{ r: 4 }} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            <TabsContent value="pie" className="mt-6">
              <div className="h-[280px] w-full min-h-[280px]">
                {chartSeries.length > 1 ? (
                  <div className="flex h-full items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/95 p-4 text-sm text-slate-200">
                    Use a single metric chart for pie visualization. Bar or Line are better for multi-metric comparisons.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%" debounce={50}>
                    <PieChart>
                      <Tooltip contentStyle={chartTooltipStyles} formatter={(value) => formatChartValue(value)} />
                      <Legend wrapperStyle={{ color: '#cbd5e1' }} />
                      <Pie
                        data={chartDataForCharts}
                        dataKey={chartSeries[0]}
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, percent }) => `${String(name)} (${((percent ?? 0) * 100).toFixed(0)}%)`}
                      >
                        {chartDataForCharts.map((_, index) => (
                          <Cell key={`pie-cell-${index}`} fill={chartPalette[index % chartPalette.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </TabsContent>
          </div>
        </div>
      </Tabs>

          <div className="mt-6 overflow-x-auto rounded-3xl border border-slate-800/75 bg-slate-950/95 p-4">
            <table className="min-w-full text-left text-sm text-slate-200">
              <thead className="border-b border-slate-800 text-slate-100">
                <tr>
                  {results.columns.map((col) => (
                    <th key={col} className="px-4 py-3 font-semibold">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-slate-950' : 'bg-slate-900'}>
                    {results.columns.map((col) => (
                      <td key={col} className="px-4 py-3 text-slate-200">{row[col] !== null && row[col] !== undefined ? String(row[col]) : '-'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {explanation && (
        <div className="space-y-4 rounded-3xl border-2 border-cyan-500/50 bg-gradient-to-br from-slate-950 to-slate-900 p-6 text-slate-100 shadow-lg shadow-cyan-500/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300">
                ✓
              </div>
              <h3 className="text-xl font-bold">Final Answer</h3>
            </div>
            <span className="rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-cyan-300">AI Generated</span>
          </div>
          
          <div className="space-y-2 rounded-2xl bg-slate-900/50 p-4 border border-slate-800/50">
            <p className="text-slate-300 leading-relaxed text-base">
              {explanation}
            </p>
          </div>
        </div>
      )}

      {results?.assumptions && results?.recommendations && (
        <div className="space-y-4 rounded-3xl border-2 border-amber-500/50 bg-gradient-to-br from-slate-950 to-slate-900 p-6 text-slate-100 shadow-lg shadow-amber-500/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
                💡
              </div>
              <h3 className="text-xl font-bold">Assumptions & Recommendations</h3>
            </div>
            <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-amber-300">AI Insights</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 rounded-2xl bg-slate-900/50 p-4 border border-amber-800/30">
              <h4 className="text-sm font-semibold text-amber-300 mb-2">📋 Data Assumptions</h4>
              <p className="text-slate-300 leading-relaxed text-sm whitespace-pre-line">
                {results.assumptions}
              </p>
            </div>

            <div className="space-y-2 rounded-2xl bg-slate-900/50 p-4 border border-amber-800/30">
              <h4 className="text-sm font-semibold text-amber-300 mb-2">🎯 Next Steps & Recommendations</h4>
              <p className="text-slate-300 leading-relaxed text-sm whitespace-pre-line">
                {results.recommendations}
              </p>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className="fixed bottom-6 left-1/2 z-50 flex max-w-md -translate-x-1/2 justify-center px-4 animate-fade-in"
          aria-live="polite"
        >
          <div
            className={`w-full rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md ${
              toast.variant === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100'
                : toast.variant === 'error'
                  ? 'border-rose-500/40 bg-rose-950/90 text-rose-50'
                  : 'border-sky-500/40 bg-slate-900/95 text-sky-100'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  </div>
);
}
