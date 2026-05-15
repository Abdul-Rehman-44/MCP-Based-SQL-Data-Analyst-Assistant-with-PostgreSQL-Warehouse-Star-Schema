'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trash2, Clock, History } from 'lucide-react';

type HistoryItem = {
  id: string;
  question: string;
  timestamp: string;
  sql?: string;
  execution_time?: number;
};

export default function QueryHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const loadHistory = () => {
      const stored = localStorage.getItem('query_history');
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    };
    loadHistory();
    
    // Listen for storage changes (in case query is run in another tab/component)
    window.addEventListener('storage', loadHistory);
    return () => window.removeEventListener('storage', loadHistory);
  }, []);

  const clearHistory = () => {
    localStorage.removeItem('query_history');
    setHistory([]);
  };

  if (history.length === 0) {
    return (
      <Card className="border border-slate-800 bg-slate-950/95 shadow-xl">
        <CardContent className="flex flex-col items-center justify-center py-12 text-slate-500">
          <History className="mb-4 h-12 w-12 opacity-20" />
          <p>No query history found. Start asking questions to see them here.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-slate-800 bg-slate-950/95 shadow-xl">
      <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 pb-4">
        <CardTitle className="text-slate-100 flex items-center gap-2">
          <History className="h-5 w-5 text-cyan-400" />
          Query History
        </CardTitle>
        <Button 
          variant="destructive" 
          size="sm" 
          onClick={clearHistory}
          className="rounded-full bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/20"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Reset History
        </Button>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {history.map((item) => (
            <div 
              key={item.id} 
              className="group rounded-2xl border border-slate-800 bg-slate-900/40 p-4 transition hover:border-slate-700 hover:bg-slate-900/60"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <Clock className="h-3 w-3" />
                  {item.timestamp}
                </span>
                {item.execution_time !== undefined && (
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-cyan-400">
                    {item.execution_time}s
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-slate-200 line-clamp-2">
                {item.question}
              </p>
              {item.sql && (
                <div className="mt-3 overflow-hidden rounded-lg bg-slate-950/80 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <code className="text-[10px] text-slate-400 break-all">
                    {item.sql.substring(0, 150)}...
                  </code>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
