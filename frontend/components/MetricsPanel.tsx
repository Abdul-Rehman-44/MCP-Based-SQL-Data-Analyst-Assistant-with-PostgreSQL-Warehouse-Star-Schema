'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { apiFetch, apiUrl } from '@/lib/api';
import type { MetricDefinition, MetricResult } from '@/lib/types';

export default function MetricsPanel() {
  const [metrics, setMetrics] = useState<MetricDefinition[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<string | null>(null);
  const [groupBy, setGroupBy] = useState<string | null>(null);
  const [result, setResult] = useState<MetricResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await apiFetch('/api/metrics/list');
        const data = await res.json();
        setMetrics(data.metrics || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  const handleCalculate = async () => {
    if (!selectedMetric) return;

    setLoading(true);
    setError(null);

    try {
      const url = new URL(apiUrl('/api/metrics/value'));
      url.searchParams.append('metric', selectedMetric);
      if (groupBy) {
        url.searchParams.append('group_by', groupBy);
      }

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error('Failed to fetch metric');

      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Metric Selection */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle className="text-lg">Metrics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Select Metric</label>
            <select
              value={selectedMetric || ''}
              onChange={(e) => setSelectedMetric(e.target.value)}
              className="w-full mt-2 px-3 py-2 border border-slate-800 rounded-md bg-slate-950 text-slate-100"
            >
              <option value="">Choose a metric...</option>
              {metrics.map((m: any) => (
                <option key={m.name} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium">Group By</label>
            <select
              value={groupBy || ''}
              onChange={(e) => setGroupBy(e.target.value || null)}
              className="w-full mt-2 px-3 py-2 border border-slate-800 rounded-md bg-slate-950 text-slate-100"
            >
              <option value="">None</option>
              <option value="store">Store</option>
              <option value="category">Category</option>
              <option value="region">Region</option>
              <option value="month">Month</option>
            </select>
          </div>

          <Button onClick={handleCalculate} disabled={!selectedMetric || loading} className="w-full">
            {loading ? 'Calculating...' : 'Calculate'}
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-lg">Results</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result && result.rows && (
            <div>
              <p className="text-sm text-slate-300 mb-4">
                Metric: <strong>{result.metric}</strong>
                {result.group_by && ` | Grouped by: ${result.group_by}`}
              </p>

              <div className="border rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800">
                      {result.columns.map((col: string) => (
                        <th key={col} className="px-4 py-2 text-left font-medium">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row: any, idx: number) => (
                      <tr key={idx} className="border-b border-slate-800 hover:bg-slate-900">
                        {result.columns.map((col: string) => (
                          <td key={col} className="px-4 py-2">
                            {typeof row[col] === 'number' ? row[col].toLocaleString() : row[col]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!result && !error && !loading && (
            <p className="text-slate-400">Select a metric and click Calculate</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
