'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { SchemaColumn } from '@/lib/types';

export default function SchemaExplorer() {
  const [schema, setSchema] = useState<Record<string, SchemaColumn[]> | null>(null);
  const [expandedTables, setExpandedTables] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSchema = async () => {
      try {
        const res = await apiFetch('/api/schema/tables');
        const data = await res.json();
        setSchema(data.schema);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSchema();
  }, []);

  const toggleTable = (tableName: string) => {
    const newExpanded = new Set(expandedTables);
    if (newExpanded.has(tableName)) {
      newExpanded.delete(tableName);
    } else {
      newExpanded.add(tableName);
    }
    setExpandedTables(newExpanded);
  };

  if (loading) return <div className="text-center py-8 text-slate-400">Loading schema...</div>;

  if (error)
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );

  return (
    <Card className="border border-slate-200/10 bg-slate-950/95 shadow-xl shadow-slate-950/20">
      <CardHeader>
        <CardTitle>Warehouse Schema</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Object.entries(schema || {}).map(([tableName, columns]: [string, any]) => (
            <div key={tableName} className="rounded-3xl border border-slate-800/70 bg-slate-900/85">
              <button
                onClick={() => toggleTable(tableName)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-slate-100 hover:bg-slate-800/80"
              >
                <span>{tableName}</span>
                {expandedTables.has(tableName) ? <ChevronDown className="w-4 h-4 text-slate-300" /> : <ChevronRight className="w-4 h-4 text-slate-300" />}
              </button>
              {expandedTables.has(tableName) && (
                <div className="border-t border-slate-800/60 bg-slate-950/90 p-4">
                  <div className="grid gap-3">
                    {columns.map((col: any) => (
                      <div key={col.name} className="flex flex-col gap-1 rounded-2xl border border-slate-800/60 bg-slate-900/90 p-3 text-sm text-slate-200">
                        <div className="flex items-center justify-between font-semibold text-slate-100">
                          <span>{col.name}</span>
                          <span className="rounded-full bg-slate-800/70 px-2 py-0.5 text-[11px] uppercase tracking-[0.16em] text-slate-300">{col.type}</span>
                        </div>
                        <div className="text-xs text-slate-400">{col.nullable ? 'Nullable' : 'Required'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
