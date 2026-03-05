import { useState, useMemo } from 'react';
import { useLocation } from 'wouter';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { GitCompare, ArrowLeft, TrendingUp, TrendingDown, Minus } from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

interface CompareJob {
  id: number;
  name: string;
  strategy: string;
  startDate: string;
  endDate: string;
  totalReturn: number | null;
  maxDrawdown: number | null;
  winRate: number | null;
  sharpeRatio: number | null;
  totalTrades: number | null;
  benchmarkReturn: number | null;
  buyThreshold: number;
  sellThreshold: number;
  stopLoss: number | null;
  takeProfit: number | null;
  equityCurve: Array<{ date: string; portfolioValue: number; benchmarkValue: number }>;
}

function MetricCell({ value, format, better }: { value: number | null; format: 'pct' | 'num' | 'ratio'; better: 'higher' | 'lower' }) {
  if (value === null) return <span className="text-muted-foreground">—</span>;
  const formatted = format === 'pct' ? `${value >= 0 ? '+' : ''}${value.toFixed(2)}%` :
                    format === 'ratio' ? value.toFixed(2) :
                    value.toFixed(0);
  return <span className={`font-mono-num font-bold ${
    format === 'pct' && value > 0 ? 'text-emerald-400' :
    format === 'pct' && value < 0 ? 'text-red-400' : 'text-foreground'
  }`}>{formatted}</span>;
}

export default function BacktestCompare() {
  const [, navigate] = useLocation();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const historyQuery = trpc.backtest.list.useQuery();
  const compareQuery = trpc.compare.getMultiple.useQuery(
    { jobIds: selectedIds },
    { enabled: selectedIds.length >= 2 }
  );

  const jobs = historyQuery.data ?? [];
  const compareData = (compareQuery.data ?? []) as CompareJob[];

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else if (selectedIds.length < 3) {
      setSelectedIds([...selectedIds, id]);
    } else {
      toast.warning('最多同时对比 3 个回测');
    }
  };

  // 合并收益曲线数据
  const chartData = useMemo(() => {
    if (compareData.length < 2) return [];
    const allDates = new Set<string>();
    compareData.forEach(job => job.equityCurve.forEach(p => allDates.add(p.date)));
    const sortedDates = Array.from(allDates).sort();

    return sortedDates.map(date => {
      const point: Record<string, number | string> = { date };
      compareData.forEach(job => {
        const ep = job.equityCurve.find(p => p.date === date);
        if (ep) {
          const initial = job.equityCurve[0]?.portfolioValue ?? 1;
          point[`${job.name}_return`] = ((ep.portfolioValue - initial) / initial) * 100;
        }
      });
      // SPY 基准（来自第一个回测）
      const firstJob = compareData[0];
      const ep = firstJob?.equityCurve.find(p => p.date === date);
      if (ep && firstJob?.equityCurve[0]) {
        const initialBenchmark = firstJob.equityCurve[0].benchmarkValue;
        if (initialBenchmark > 0) {
          point['SPY基准'] = ((ep.benchmarkValue - initialBenchmark) / initialBenchmark) * 100;
        }
      }
      return point;
    });
  }, [compareData]);

  const metrics = [
    { key: 'totalReturn', label: '总收益率', format: 'pct' as const, better: 'higher' as const },
    { key: 'benchmarkReturn', label: 'SPY基准', format: 'pct' as const, better: 'higher' as const },
    { key: 'maxDrawdown', label: '最大回撤', format: 'pct' as const, better: 'lower' as const },
    { key: 'winRate', label: '胜率', format: 'pct' as const, better: 'higher' as const },
    { key: 'sharpeRatio', label: '夏普比率', format: 'ratio' as const, better: 'higher' as const },
    { key: 'totalTrades', label: '总交易次数', format: 'num' as const, better: 'higher' as const },
  ];

  return (
    <Layout>
      <div className="container py-6 sm:py-8 max-w-6xl">
        {/* 标题 */}
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate('/history')} className="gap-1">
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">返回历史</span>
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <GitCompare className="w-6 h-6 text-primary" />
              回测对比
            </h1>
            <p className="text-muted-foreground text-sm">选择 2-3 个回测进行并排对比分析</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：选择回测 */}
          <div className="lg:col-span-1">
            <div className="p-4 rounded-lg border border-border bg-card">
              <h2 className="font-semibold text-foreground mb-3 text-sm flex items-center justify-between">
                选择回测
                <span className="text-xs text-muted-foreground font-normal">已选 {selectedIds.length}/3</span>
              </h2>
              {historyQuery.isLoading ? (
                <div className="space-y-2">
                  {[1,2,3].map(i => <div key={i} className="h-14 rounded-lg bg-muted/30 animate-pulse" />)}
                </div>
              ) : jobs.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-4">暂无回测记录</p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {jobs.filter((j: any) => j.status === 'completed').map((job: any, idx: number) => {
                    const isSelected = selectedIds.includes(job.id);
                    const colorIdx = selectedIds.indexOf(job.id);
                    return (
                      <button
                        key={job.id}
                        onClick={() => toggleSelect(job.id)}
                        className={`w-full p-3 rounded-lg border text-left transition-all ${
                          isSelected
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-muted/20 hover:border-primary/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {isSelected && (
                            <div
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: COLORS[colorIdx] }}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{job.name}</p>
                            <p className="text-xs text-muted-foreground">{job.startDate} ~ {job.endDate}</p>
                          </div>
                          {job.totalReturn !== null && (
                            <span className={`text-xs font-mono-num font-bold shrink-0 ${
                              Number(job.totalReturn) >= 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}>
                              {Number(job.totalReturn) >= 0 ? '+' : ''}{Number(job.totalReturn).toFixed(1)}%
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {selectedIds.length >= 2 && (
                <Button
                  className="w-full mt-3 gap-2"
                  size="sm"
                  onClick={() => compareQuery.refetch()}
                  disabled={compareQuery.isFetching}
                >
                  <GitCompare className="w-4 h-4" />
                  {compareQuery.isFetching ? '加载中...' : '更新对比'}
                </Button>
              )}
            </div>
          </div>

          {/* 右侧：对比结果 */}
          <div className="lg:col-span-2 space-y-4">
            {selectedIds.length < 2 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-border rounded-lg">
                <GitCompare className="w-10 h-10 text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground">请从左侧选择至少 2 个已完成的回测</p>
              </div>
            ) : compareQuery.isLoading ? (
              <div className="h-64 flex items-center justify-center">
                <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
              </div>
            ) : compareData.length >= 2 ? (
              <>
                {/* 收益曲线对比图 */}
                <div className="p-4 rounded-lg border border-border bg-card">
                  <h3 className="font-semibold text-foreground mb-4 text-sm">收益率曲线对比</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} interval="preserveStartEnd" />
                        <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickLine={false} tickFormatter={v => `${v.toFixed(0)}%`} />
                        <Tooltip
                          contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                          formatter={(v: number) => [`${v.toFixed(2)}%`]}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        {compareData.map((job, i) => (
                          <Line key={job.id} type="monotone" dataKey={`${job.name}_return`} name={job.name} stroke={COLORS[i]} strokeWidth={2} dot={false} />
                        ))}
                        <Line type="monotone" dataKey="SPY基准" stroke="#6b7280" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 指标对比表 */}
                <div className="p-4 rounded-lg border border-border bg-card overflow-x-auto">
                  <h3 className="font-semibold text-foreground mb-4 text-sm">关键指标对比</h3>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 pr-4 text-muted-foreground font-medium text-xs">指标</th>
                        {compareData.map((job, i) => (
                          <th key={job.id} className="text-right py-2 px-2 text-xs font-medium" style={{ color: COLORS[i] }}>
                            {job.name.length > 12 ? job.name.slice(0, 12) + '…' : job.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.map(m => (
                        <tr key={m.key} className="border-b border-border/50">
                          <td className="py-2 pr-4 text-muted-foreground text-xs">{m.label}</td>
                          {compareData.map(job => (
                            <td key={job.id} className="text-right py-2 px-2">
                              <MetricCell
                                value={(job as any)[m.key]}
                                format={m.format}
                                better={m.better}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr className="border-b border-border/50">
                        <td className="py-2 pr-4 text-muted-foreground text-xs">止损设置</td>
                        {compareData.map(job => (
                          <td key={job.id} className="text-right py-2 px-2 text-xs font-mono-num text-foreground">
                            {job.stopLoss ? `-${job.stopLoss}%` : '—'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 text-muted-foreground text-xs">止盈设置</td>
                        {compareData.map(job => (
                          <td key={job.id} className="text-right py-2 px-2 text-xs font-mono-num text-foreground">
                            {job.takeProfit ? `+${job.takeProfit}%` : '—'}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* 策略配置对比 */}
                <div className="p-4 rounded-lg border border-border bg-card overflow-x-auto">
                  <h3 className="font-semibold text-foreground mb-4 text-sm">策略配置对比</h3>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 pr-4 text-muted-foreground font-medium text-xs">配置项</th>
                        {compareData.map((job, i) => (
                          <th key={job.id} className="text-right py-2 px-2 text-xs font-medium" style={{ color: COLORS[i] }}>
                            {job.name.length > 12 ? job.name.slice(0, 12) + '…' : job.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { label: '策略类型', key: 'strategy' },
                        { label: '时间范围', key: 'dateRange' },
                        { label: '买入阈值', key: 'buyThreshold' },
                        { label: '卖出阈值', key: 'sellThreshold' },
                      ].map(row => (
                        <tr key={row.key} className="border-b border-border/50">
                          <td className="py-2 pr-4 text-muted-foreground text-xs">{row.label}</td>
                          {compareData.map(job => (
                            <td key={job.id} className="text-right py-2 px-2 text-xs text-foreground">
                              {row.key === 'dateRange' ? `${job.startDate.slice(5)} ~ ${job.endDate.slice(5)}` :
                               row.key === 'buyThreshold' ? `${job.buyThreshold}分` :
                               row.key === 'sellThreshold' ? `${job.sellThreshold}分` :
                               (job as any)[row.key]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </Layout>
  );
}
