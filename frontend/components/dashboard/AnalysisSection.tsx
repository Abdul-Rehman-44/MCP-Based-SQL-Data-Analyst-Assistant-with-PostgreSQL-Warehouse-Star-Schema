import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface AnalysisSectionProps {
  data?: {
    monthly_revenue: { month: string; revenue: number }[];
    top_categories: { product: string; revenue: number }[];
  };
}

export default function AnalysisSection({ data }: AnalysisSectionProps) {
  const monthlyData = data?.monthly_revenue || [];
  const categoryData = data?.top_categories || [];

  return (
    <Card className="border border-slate-200/10 bg-slate-950/95 shadow-2xl shadow-slate-950/20">
      <CardHeader>
        <CardTitle>Insights & Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[1.75rem] border border-slate-800/80 bg-slate-900/95 p-6 shadow-xl shadow-slate-950/30">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-cyan-300/80">Monthly revenue</p>
                <p className="mt-3 text-2xl font-semibold text-white">Performance trend</p>
              </div>
              <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-200">Revenue focus</span>
            </div>
            <div className="mt-6 h-[320px]">
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#334155" />
                    <XAxis dataKey="month" tick={{ fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#cbd5e1' }} axisLine={false} tickLine={false} tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={{ background: '#0f172a', borderColor: '#334155', borderRadius: 12 }} />
                    <Line type="monotone" dataKey="revenue" stroke="#22d3ee" strokeWidth={4} dot={{ r: 5, fill: '#22d3ee' }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-slate-500">Loading monthly trend...</div>
              )}
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-slate-800/80 bg-slate-900/95 p-6 shadow-xl shadow-slate-950/30">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.16em] text-slate-400">Top categories</p>
                <p className="mt-3 text-2xl font-semibold text-white">Revenue leaders</p>
              </div>
              <span className="rounded-full bg-slate-800/90 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">Category mix</span>
            </div>
            <div className="mt-6 h-[320px]">
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#334155" />
                    <XAxis dataKey="product" tick={{ fill: '#cbd5e1' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#cbd5e1' }} axisLine={false} tickLine={false} tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={{ background: '#0f172a', borderColor: '#334155', borderRadius: 12 }} />
                    <Bar dataKey="revenue" fill="#8b5cf6" radius={[12, 12, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-slate-500">Loading category mix...</div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
