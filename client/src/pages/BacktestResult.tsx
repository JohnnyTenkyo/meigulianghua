import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'wouter';
import Layout from '@/components/Layout';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  TrendingUp, TrendingDown, BarChart2, Activity, AlertTriangle, CheckCircle2,
  Download, ArrowLeft, RefreshCw, Clock, Target, Percent, DollarSign
} from 'lucide-react';
import { Link } from 'wouter';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { exportBacktestPDF } from '@/lib/exportPDF';

// ===== 辅助函数 =====
function fmtPct(v: number | null | undefined, digits = 2) {
  if (v == null) return '-';
  const sign = v >= 0 ? '+' : '';
  return `${sign}${v.toFixed(digits)}%`;
}
function fmtUSD(v: number | null | undefined) {
  if (v == null) return '-';
  const sign = v >= 0 ? '+' : '';
  return `${sign}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function fmtPrice(v: number | null | undefined) {
  if (v == null) return '-';
  return `$${v.toFixed(2)}`;
}
function colorClass(v: number | null | undefined) {
  if (v == null) return 'text-muted-foreground';
  return v >= 0 ? 'profit-text' : 'loss-text';
}

// ===== 进度条 =====
function ProgressBar({ progress, status }: { progress: number; status: string }) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2 text-sm">
        <span className="text-muted-foreground">回测进度</span>
        <span className="text-primary font-mono-num font-bold">{progress}%</span>
      </div>
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <div
          className="h-2 rounded-full transition-all duration-500"
          style={{
            width: `${progress}%`,
            background: status === 'failed'
              ? 'oklch(0.60 0.22 25)'
              : 'linear-gradient(90deg, oklch(0.65 0.18 200), oklch(0.75 0.18 180))',
          }}
        />
      </div>
      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
        {status === 'running' && <RefreshCw className="w-3 h-3 animate-spin" />}
        {status === 'completed' && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
        {status === 'failed' && <AlertTriangle className="w-3 h-3 text-red-400" />}
        <span>
          {status === 'pending' && '等待开始...'}
          {status === 'running' && '正在获取数据并计算指标...'}
          {status === 'completed' && '回测完成'}
          {status === 'failed' && '回测失败'}
        </span>
      </div>
    </div>
  );
}

// ===== 统计卡片 =====
function StatCard({ label, value, sub, icon: Icon, color }: {
  label: string; value: string; sub?: string; icon: any; color: string;
}) {
  return (
    <div className="p-4 rounded-lg border border-border bg-card">
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <div className={`w-7 h-7 rounded-md flex items-center justify-center ${color}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <div className="text-xl font-bold font-mono-num text-foreground">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

// ===== 自定义图表 Tooltip =====
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg text-xs">
      <p className="text-muted-foreground mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-bold font-mono-num" style={{ color: p.color }}>
            {typeof p.value === 'number' ? `$${p.value.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : p.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ===== 主组件 =====
export default function BacktestResult() {
  const params = useParams<{ id: string }>();
  const jobId = Number(params.id);
  const [, navigate] = useLocation();
  const [polling, setPolling] = useState(true);
  const [activeTab, setActiveTab] = useState<'chart' | 'trades' | 'summary'>('chart');
  const [tradeFilter, setTradeFilter] = useState<'all' | 'profit' | 'loss'>('all');
  const [sortField, setSortField] = useState<'buyDate' | 'pnlPercent' | 'holdingDays'>('buyDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // 轮询状态
  const statusQuery = trpc.backtest.status.useQuery(
    { jobId },
    { refetchInterval: polling ? 3000 : false, enabled: !!jobId }
  );

  // 完整结果
  const resultQuery = trpc.backtest.result.useQuery(
    { jobId },
    { enabled: statusQuery.data?.status === 'completed' }
  );

  useEffect(() => {
    const status = statusQuery.data?.status;
    if (status === 'completed' || status === 'failed') {
      setPolling(false);
    }
  }, [statusQuery.data?.status]);

  const job = statusQuery.data;
  const result = resultQuery.data;
  const isCompleted = job?.status === 'completed';
  const isFailed = job?.status === 'failed';
  const isRunning = job?.status === 'running' || job?.status === 'pending';

  // 导出 PDF
  const exportPDF = () => {
    if (!result) return;
    exportBacktestPDF({
      job: result.job,
      trades: result.trades,
    });
    toast.success('PDF 导出成功');
  };

  // 导出 Excel
  const exportExcel = () => {
    if (!result) return;
    const rows = result.trades.map(t => ({
      '股票代码': t.symbol,
      '买入日期': t.buyDate,
      '买入价格': t.buyPrice,
      '买入评分': t.buyScore?.toFixed(1) ?? '-',
      '卖出日期': t.sellDate ?? '持仓中',
      '卖出价格': t.sellPrice ?? '-',
      '卖出评分': t.sellScore?.toFixed(1) ?? '-',
      '持有天数': t.holdingDays ?? '-',
      '投入金额': t.investAmount.toFixed(2),
      '盈亏金额': t.pnl?.toFixed(2) ?? '-',
      '收益率(%)': t.pnlPercent?.toFixed(2) ?? '-',
      '状态': t.status === 'closed' ? '已平仓' : '持仓中',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '交易记录');

    // 汇总sheet
    const summary = [
      { '指标': '总收益率', '数值': `${result.job.totalReturn?.toFixed(2) ?? '-'}%` },
      { '指标': '基准收益率(SPY)', '数值': `${result.job.benchmarkReturn?.toFixed(2) ?? '-'}%` },
      { '指标': '最大回撤', '数值': `${result.job.maxDrawdown?.toFixed(2) ?? '-'}%` },
      { '指标': '胜率', '数值': `${result.job.winRate?.toFixed(2) ?? '-'}%` },
      { '指标': '夏普比率', '数值': result.job.sharpeRatio?.toFixed(3) ?? '-' },
      { '指标': '总交易次数', '数值': String(result.job.totalTrades ?? 0) },
      { '指标': '扫描股票数', '数值': String(result.job.stocksScanned ?? 0) },
      { '指标': '回测开始', '数值': result.job.startDate },
      { '指标': '回测结束', '数值': result.job.endDate },
      { '指标': '初始资金', '数值': `$${result.job.initialCapital.toLocaleString()}` },
    ];
    const ws2 = XLSX.utils.json_to_sheet(summary);
    XLSX.utils.book_append_sheet(wb, ws2, '回测摘要');
    XLSX.writeFile(wb, `回测报告_${result.job.name}_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Excel 导出成功');
  };

  // 处理图表数据
  const chartData = result?.equityCurve?.map((p: any) => ({
    date: p.date,
    策略净值: Math.round(p.portfolioValue),
    基准SPY: Math.round(p.benchmarkValue),
  })) ?? [];

  // 处理交易数据
  const trades = result?.trades ?? [];
  const filteredTrades = trades
    .filter(t => {
      if (tradeFilter === 'profit') return (t.pnl ?? 0) > 0;
      if (tradeFilter === 'loss') return (t.pnl ?? 0) <= 0;
      return true;
    })
    .sort((a, b) => {
      let av: any, bv: any;
      if (sortField === 'buyDate') { av = a.buyDate; bv = b.buyDate; }
      else if (sortField === 'pnlPercent') { av = a.pnlPercent ?? 0; bv = b.pnlPercent ?? 0; }
      else { av = a.holdingDays ?? 0; bv = b.holdingDays ?? 0; }
      return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
    });

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  return (
    <Layout>
      <div className="container py-6">
        {/* 面包屑 */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <Link href="/history">
            <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
              回测历史
            </button>
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm text-foreground">{job?.name ?? `回测 #${jobId}`}</span>
          <Badge variant={isCompleted ? 'default' : isFailed ? 'destructive' : 'secondary'} className="text-xs">
            {job?.status === 'pending' ? '等待中' : job?.status === 'running' ? '运行中' : job?.status === 'completed' ? '已完成' : '失败'}
          </Badge>
        </div>

        {/* 进度区域 */}
        {isRunning && (
          <div className="p-6 rounded-lg border border-border bg-card mb-6">
            <ProgressBar progress={job?.progress ?? 0} status={job?.status ?? 'pending'} />
            <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Activity className="w-4 h-4" />
                已扫描: <span className="text-foreground font-medium">{job?.stocksScanned ?? 0} 只股票</span>
              </div>
            </div>
          </div>
        )}

        {/* 失败提示 */}
        {isFailed && (
          <div className="p-4 rounded-lg border border-destructive/50 bg-destructive/10 mb-6 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">回测失败</p>
              <p className="text-xs text-muted-foreground mt-0.5">{job?.errorMessage ?? '未知错误'}</p>
            </div>
            <Link href="/backtest/new" className="ml-auto">
              <Button size="sm" variant="outline">重新配置</Button>
            </Link>
          </div>
        )}

        {/* 完成后展示结果 */}
        {isCompleted && result && (
          <>
            {/* 统计卡片 */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 sm:gap-3 mb-6">
              <StatCard
                label="总收益率"
                value={fmtPct(result.job.totalReturn)}
                sub={`初始 $${result.job.initialCapital.toLocaleString()}`}
                icon={TrendingUp}
                color={(result.job.totalReturn ?? 0) >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}
              />
              <StatCard
                label="基准(SPY)"
                value={fmtPct(result.job.benchmarkReturn)}
                sub="大盘涨跌幅"
                icon={BarChart2}
                color="bg-blue-500/10 text-blue-400"
              />
              <StatCard
                label="超额收益"
                value={fmtPct((result.job.totalReturn ?? 0) - (result.job.benchmarkReturn ?? 0))}
                sub="vs SPY"
                icon={Target}
                color={(result.job.totalReturn ?? 0) >= (result.job.benchmarkReturn ?? 0) ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}
              />
              <StatCard
                label="最大回撤"
                value={`-${result.job.maxDrawdown?.toFixed(2) ?? '-'}%`}
                sub="最大亏损幅度"
                icon={TrendingDown}
                color="bg-orange-500/10 text-orange-400"
              />
              <StatCard
                label="胜率"
                value={fmtPct(result.job.winRate, 1)}
                sub={`${result.job.totalTrades ?? 0} 笔交易`}
                icon={Percent}
                color="bg-purple-500/10 text-purple-400"
              />
              <StatCard
                label="夏普比率"
                value={result.job.sharpeRatio?.toFixed(3) ?? '-'}
                sub="风险调整收益"
                icon={Activity}
                color="bg-cyan-500/10 text-cyan-400"
              />
              <StatCard
                label="总收益金额"
                value={(() => {
                  const amt = result.summary?.totalReturnAmount;
                  if (amt != null) return `${amt >= 0 ? '+' : ''}$${Math.abs(amt).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
                  if (result.job.totalReturn != null) return `${result.job.totalReturn >= 0 ? '+' : ''}$${Math.abs(result.job.initialCapital * result.job.totalReturn / 100).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
                  return '-';
                })()}
                sub={(() => {
                  const fc = result.summary?.finalCapital;
                  return `初始 $${result.job.initialCapital.toLocaleString()} → 终值 $${fc != null ? fc.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) : (result.job.initialCapital * (1 + (result.job.totalReturn ?? 0) / 100)).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
                })()}
                icon={DollarSign}
                color={(result.job.totalReturn ?? 0) >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}
              />
              <StatCard
                label="扫描股票"
                value={String(result.job.stocksScanned ?? 0)}
                sub="有效数据股票"
                icon={BarChart2}
                color="bg-muted text-muted-foreground"
              />
            </div>

                {/* 导出按钮 */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
              <div className="flex gap-1 flex-wrap">
                <button
                  onClick={() => setActiveTab('chart')}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${activeTab === 'chart' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  收益曲线
                </button>
                <button
                  onClick={() => setActiveTab('trades')}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${activeTab === 'trades' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  交易明细 ({result.trades.length})
                </button>
                <button
                  onClick={() => setActiveTab('summary')}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${activeTab === 'summary' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  统计摘要
                </button>
              </div>
              <div className="flex gap-2 sm:ml-auto">
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={exportPDF}>
                  <Download className="w-3.5 h-3.5" />
                  PDF
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={exportExcel}>
                  <Download className="w-3.5 h-3.5" />
                  Excel
                </Button>
              </div>
            </div>

            {/* 收益曲线图表 */}
            {activeTab === 'chart' && (
              <div className="p-5 rounded-lg border border-border bg-card mb-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
                  <h2 className="font-semibold text-foreground text-sm sm:text-base">策略收益 vs SPY 大盘对比</h2>
                  <div className="flex gap-4 text-xs sm:ml-auto">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-primary inline-block" />
                      <span className="text-muted-foreground">策略净值</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 bg-blue-400 inline-block" />
                      <span className="text-muted-foreground">SPY基准</span>
                    </div>
                  </div>
                </div>
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={360}>
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.02 240)" />
                      <XAxis
                        dataKey="date"
                        tick={{ fill: 'oklch(0.55 0.01 240)', fontSize: 11 }}
                        tickFormatter={d => d.slice(5)}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        tick={{ fill: 'oklch(0.55 0.01 240)', fontSize: 11 }}
                        tickFormatter={v => `$${(v / 1000).toFixed(0)}K`}
                        width={60}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <ReferenceLine y={result.job.initialCapital} stroke="oklch(0.35 0.02 240)" strokeDasharray="4 4" />
                      <Line
                        type="monotone"
                        dataKey="策略净值"
                        stroke="oklch(0.65 0.18 200)"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="基准SPY"
                        stroke="oklch(0.65 0.18 240)"
                        strokeWidth={1.5}
                        strokeDasharray="5 3"
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                    暂无图表数据
                  </div>
                )}
              </div>
            )}

            {/* 统计摘要 Tab */}
            {activeTab === 'summary' && (
              <div className="rounded-lg border border-border bg-card p-5">
                <h2 className="font-semibold text-foreground mb-4">回测统计摘要</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <h3 className="text-xs text-muted-foreground uppercase tracking-wide">收益指标</h3>
                    {[
                      { label: '总收益率', value: fmtPct(result.job.totalReturn), color: colorClass(result.job.totalReturn) },
                      { label: '总收益金额', value: (() => { const amt = result.summary?.totalReturnAmount; if (amt != null) return `${amt >= 0 ? '+' : ''}$${Math.abs(amt).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`; if (result.job.totalReturn != null) return `${result.job.totalReturn >= 0 ? '+' : ''}$${Math.abs(result.job.initialCapital * result.job.totalReturn / 100).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`; return '-'; })(), color: colorClass(result.job.totalReturn) },
                      { label: '初始资金', value: `$${result.job.initialCapital.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, color: 'text-foreground' },
                      { label: '期末资金', value: (() => { const fc = result.summary?.finalCapital; return fc != null ? `$${fc.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}` : '-'; })(), color: colorClass(result.job.totalReturn) },
                      { label: 'SPY基准收益', value: fmtPct(result.job.benchmarkReturn), color: 'text-blue-400' },
                      { label: '超额收益 (Alpha)', value: fmtPct((result.job.totalReturn ?? 0) - (result.job.benchmarkReturn ?? 0)), color: colorClass((result.job.totalReturn ?? 0) - (result.job.benchmarkReturn ?? 0)) },
                      { label: '最大回撤', value: `-${result.job.maxDrawdown?.toFixed(2) ?? '-'}%`, color: 'text-orange-400' },
                      { label: '夏普比率', value: result.job.sharpeRatio?.toFixed(3) ?? '-', color: 'text-foreground' },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-border/50">
                        <span className="text-sm text-muted-foreground">{row.label}</span>
                        <span className={`text-sm font-bold font-mono-num ${row.color}`}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-xs text-muted-foreground uppercase tracking-wide">交易统计</h3>
                    {[
                      { label: '总交易次数', value: String(result.job.totalTrades ?? 0) },
                      { label: '盈利交易', value: String(result.trades.filter(t => (t.pnl ?? 0) > 0).length) },
                      { label: '亏损交易', value: String(result.trades.filter(t => (t.pnl ?? 0) <= 0).length) },
                      { label: '胜率', value: fmtPct(result.job.winRate, 1) },
                      { label: '扫描股票数', value: String(result.job.stocksScanned ?? 0) },
                      { label: '回测时间段', value: `${result.job.startDate} ~ ${result.job.endDate}` },
                      { label: '初始资金', value: `$${result.job.initialCapital.toLocaleString()}` },
                      { label: '总交易费用', value: result.summary?.totalFees != null ? `$${result.summary.totalFees.toFixed(2)}` : (() => { const fees = result.trades.reduce((s, t) => { const qty = t.quantity; const ba = t.investAmount; const sa = t.sellPrice ? qty * t.sellPrice : 0; const bf = Math.min(qty*0.0039, ba*0.005) + Math.min(Math.max(qty*0.004, 1), ba*0.005); const sf = sa > 0 ? Math.min(qty*0.0039, sa*0.005) + Math.min(Math.max(qty*0.004, 1), sa*0.005) : 0; return s + bf + sf; }, 0); return `$${fees.toFixed(2)}`; })() },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-border/50">
                        <span className="text-sm text-muted-foreground">{row.label}</span>
                        <span className="text-sm font-bold font-mono-num text-foreground">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {/* 策略参数 */}
                <div className="mt-4 pt-4 border-t border-border">
                  <h3 className="text-xs text-muted-foreground uppercase tracking-wide mb-3">策略参数</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      { label: '策略类型', value: result.job.strategy === 'classic' ? '经典策略' : result.job.strategy === 'aggressive' ? '激进策略' : result.job.strategy === 'conservative' ? '保守策略' : '自定义策略', color: 'text-primary' },
                      { label: '买入阈值', value: `${result.job.buyThreshold} 分`, color: 'text-emerald-400' },
                      { label: '卖出阈值', value: `${result.job.sellThreshold} 分`, color: 'text-red-400' },
                      { label: '单仓比例', value: `${result.job.positionSize}%`, color: 'text-foreground' },
                      { label: '止损线', value: result.job.stopLoss != null ? `-${result.job.stopLoss}%` : '未启用', color: result.job.stopLoss != null ? 'text-red-400' : 'text-muted-foreground' },
                      { label: '止盈线', value: result.job.takeProfit != null ? `+${result.job.takeProfit}%` : '未启用', color: result.job.takeProfit != null ? 'text-emerald-400' : 'text-muted-foreground' },
                    ].map((item, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/30 border border-border/50">
                        <div className="text-xs text-muted-foreground mb-1">{item.label}</div>
                        <div className={`text-sm font-bold font-mono-num ${item.color}`}>{item.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 交易明细表格 */}
            {activeTab === 'trades' && (
              <div className="rounded-lg border border-border bg-card overflow-hidden">
                {/* 过滤器 */}
                <div className="flex items-center gap-2 p-4 border-b border-border">
                  {[
                    { key: 'all', label: `全部 (${trades.length})` },
                    { key: 'profit', label: `盈利 (${trades.filter(t => (t.pnl ?? 0) > 0).length})` },
                    { key: 'loss', label: `亏损 (${trades.filter(t => (t.pnl ?? 0) <= 0).length})` },
                  ].map(f => (
                    <button
                      key={f.key}
                      onClick={() => setTradeFilter(f.key as any)}
                      className={`px-3 py-1 text-xs rounded-md transition-colors ${tradeFilter === f.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm quant-table">
                    <thead>
                      <tr>
                        {[
                          { key: null, label: '股票' },
                          { key: 'buyDate', label: '买入日期' },
                          { key: null, label: '买入价' },
                          { key: null, label: '买入评分' },
                          { key: null, label: '买入信号' },
                          { key: null, label: '卖出日期' },
                          { key: null, label: '卖出价' },
                          { key: 'holdingDays', label: '持有天数' },
                          { key: null, label: '投入金额' },
                          { key: null, label: '盈亏金额' },
                          { key: 'pnlPercent', label: '收益率' },
                          { key: null, label: '卖出原因' },
                          { key: null, label: '费用' },
                          { key: null, label: '状态' },
                        ].map((col, i) => (
                          <th
                            key={i}
                            className={`px-3 py-2.5 text-left ${col.key ? 'cursor-pointer hover:text-foreground' : ''}`}
                            onClick={() => col.key && handleSort(col.key as any)}
                          >
                            {col.label}
                            {col.key === sortField && <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTrades.length === 0 ? (
                        <tr>
                          <td colSpan={12} className="px-3 py-8 text-center text-muted-foreground text-sm">
                            暂无交易记录
                          </td>
                        </tr>
                      ) : filteredTrades.map((t, i) => (
                        <tr key={i} className="border-t border-border">
                          <td className="px-3 py-2.5 font-medium text-foreground font-mono-num">{t.symbol}</td>
                          <td className="px-3 py-2.5 text-muted-foreground text-xs">{t.buyDate}</td>
                          <td className="px-3 py-2.5 font-mono-num">{fmtPrice(t.buyPrice)}</td>
                          <td className="px-3 py-2.5">
                            <span className={`text-xs font-mono-num ${(t.buyScore ?? 0) >= 70 ? 'score-high' : (t.buyScore ?? 0) >= 50 ? 'score-mid' : 'score-low'}`}>
                              {t.buyScore?.toFixed(1) ?? '-'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="text-xs text-cyan-400 max-w-[120px] block truncate" title={(t as any).buySignals ?? ''}>
                              {(t as any).buySignals ?? '-'}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-muted-foreground text-xs">{t.sellDate ?? '-'}</td>
                          <td className="px-3 py-2.5 font-mono-num">{fmtPrice(t.sellPrice)}</td>
                          <td className="px-3 py-2.5 text-muted-foreground font-mono-num text-xs">{t.holdingDays ?? '-'}</td>
                          <td className="px-3 py-2.5 font-mono-num text-xs">${t.investAmount.toFixed(0)}</td>
                          <td className={`px-3 py-2.5 font-mono-num text-xs font-medium ${colorClass(t.pnl)}`}>
                            {fmtUSD(t.pnl)}
                          </td>
                          <td className={`px-3 py-2.5 font-mono-num font-bold ${colorClass(t.pnlPercent)}`}>
                            {fmtPct(t.pnlPercent)}
                          </td>
                          <td className="px-3 py-2.5">
                            {(t as any).sellReason ? (
                              <span className={`text-xs ${
                                (t as any).sellReason?.includes('止损') ? 'text-red-400' :
                                (t as any).sellReason?.includes('止盈') ? 'text-emerald-400' : 'text-muted-foreground'
                              }`}>
                                {(t as any).sellReason}
                              </span>
                            ) : <span className="text-xs text-muted-foreground">-</span>}
                          </td>
                          <td className="px-3 py-2.5 font-mono-num text-xs text-amber-400">
                            {(() => {
                              const qty = t.quantity;
                              const ba = t.investAmount;
                              const sa = t.sellPrice ? qty * t.sellPrice : 0;
                              const bf = Math.min(qty*0.0039, ba*0.005) + Math.min(Math.max(qty*0.004, 1), ba*0.005);
                              const sf = sa > 0 ? Math.min(qty*0.0039, sa*0.005) + Math.min(Math.max(qty*0.004, 1), sa*0.005) : 0;
                              return `$${(bf + sf).toFixed(2)}`;
                            })()}
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant={t.status === 'closed' ? 'secondary' : 'default'} className="text-xs">
                              {t.status === 'closed' ? '已平仓' : '持仓中'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

            {/* 等待中的占位 */}
        {!isCompleted && !isFailed && !isRunning && (
          <div className="p-12 rounded-lg border border-border bg-card text-center">
            <Clock className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">正在加载回测信息...</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
