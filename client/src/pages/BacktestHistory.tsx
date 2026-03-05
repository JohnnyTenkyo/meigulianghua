import { useState, useRef, useEffect } from 'react';
import { Link } from 'wouter';
import Layout from '@/components/Layout';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/_core/hooks/useAuth';
import { getLoginUrl } from '@/const';
import {
  PlusCircle, Trash2, ExternalLink, TrendingUp, TrendingDown,
  Clock, CheckCircle2, AlertTriangle, RefreshCw, BarChart2, GitCompare
} from 'lucide-react';
import { toast } from 'sonner';

function fmtPct(v: number | null | undefined) {
  if (v == null) return '-';
  const sign = v >= 0 ? '+' : '';
  return `${sign}${v.toFixed(2)}%`;
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'completed') return <Badge className="text-xs bg-emerald-500/20 text-emerald-400 border-emerald-500/30">已完成</Badge>;
  if (status === 'running') return <Badge className="text-xs bg-blue-500/20 text-blue-400 border-blue-500/30">运行中</Badge>;
  if (status === 'pending') return <Badge className="text-xs bg-yellow-500/20 text-yellow-400 border-yellow-500/30">等待中</Badge>;
  return <Badge variant="destructive" className="text-xs">失败</Badge>;
}

const MARKET_CAP_LABELS: Record<string, string> = {
  all: '无限制',
  '1b': '10亿+',
  '10b': '100亿+',
  '100b': '1000亿+',
  '500b': '5000亿+',
};

const STRATEGY_LABELS: Record<string, string> = {
  classic: '经典',
  aggressive: '激进',
  conservative: '保守',
  custom: '自定义',
};

export default function BacktestHistory() {
  const { isAuthenticated } = useAuth();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const prevStatusRef = useRef<Record<number, string>>({});

  // 有运行中的任务时，每 5 秒轮询一次
  const hasRunning = Object.values(prevStatusRef.current).some(s => s === 'running' || s === 'pending');
  const listQuery = trpc.backtest.list.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: hasRunning ? 5000 : false,
    refetchIntervalInBackground: true,
  });

  // 监听任务状态变化，完成时提示
  useEffect(() => {
    const jobs = listQuery.data ?? [];
    jobs.forEach((job: any) => {
      const prev = prevStatusRef.current[job.id];
      if (prev && prev !== 'completed' && job.status === 'completed') {
        toast.success(`回测「${job.name}」已完成！点击查看报告`, {
          duration: 8000,
          action: {
            label: '查看报告',
            onClick: () => window.location.href = `/backtest/${job.id}`,
          },
        });
      }
      if (prev && prev !== 'failed' && job.status === 'failed') {
        toast.error(`回测「${job.name}」失败，请重新创建`);
      }
      prevStatusRef.current[job.id] = job.status;
    });
  }, [listQuery.data]);
  const deleteJob = trpc.backtest.delete.useMutation({
    onSuccess: () => {
      toast.success('回测记录已删除');
      listQuery.refetch();
      setDeletingId(null);
    },
    onError: (err) => {
      toast.error(`删除失败: ${err.message}`);
      setDeletingId(null);
    },
  });

  if (!isAuthenticated) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <BarChart2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-bold text-foreground mb-2">请先登录</h2>
          <p className="text-muted-foreground mb-6">登录后查看您的回测历史记录</p>
          <Button onClick={() => window.location.href = getLoginUrl()}>登录</Button>
        </div>
      </Layout>
    );
  }

  const jobs = listQuery.data ?? [];

  return (
    <Layout>
      <div className="container py-8">
        {/* 标题 */}
        <div className="flex items-center justify-between mb-6 gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground mb-1">回测历史</h1>
            <p className="text-muted-foreground text-sm">共 {jobs.length} 条回测记录</p>
          </div>
          <Link href="/backtest/new">
            <Button className="gap-2">
              <PlusCircle className="w-4 h-4" />
              新建回测
            </Button>
          </Link>
        </div>

        {/* 加载中 */}
        {listQuery.isLoading && (
          <div className="flex items-center justify-center py-16">
            <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* 空状态 */}
        {!listQuery.isLoading && jobs.length === 0 && (
          <div className="p-16 rounded-lg border border-border bg-card text-center">
            <BarChart2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-foreground mb-2">还没有回测记录</h2>
            <p className="text-muted-foreground text-sm mb-6">创建您的第一个回测，验证交易策略的有效性</p>
            <Link href="/backtest/new">
              <Button className="gap-2">
                <PlusCircle className="w-4 h-4" />
                创建第一个回测
              </Button>
            </Link>
          </div>
        )}

        {/* 回测列表 */}
        <div className="space-y-3">
          {jobs.map(job => {
            const isCompleted = job.status === 'completed';
            const isFailed = job.status === 'failed';
            const isRunning = job.status === 'running' || job.status === 'pending';
            const totalReturn = job.totalReturn;
            const benchmarkReturn = job.benchmarkReturn;
            const alpha = totalReturn != null && benchmarkReturn != null ? totalReturn - benchmarkReturn : null;

            return (
              <div key={job.id} className="p-5 rounded-lg border border-border bg-card hover:border-primary/30 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  {/* 左侧信息 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="font-semibold text-foreground truncate">{job.name}</h3>
                      <StatusBadge status={job.status} />
                      <Badge variant="outline" className="text-xs shrink-0">
                        {STRATEGY_LABELS[job.strategy] ?? job.strategy}
                      </Badge>
                      <Badge variant="outline" className="text-xs shrink-0">
                        {MARKET_CAP_LABELS[job.marketCapFilter] ?? job.marketCapFilter}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:gap-4 text-xs text-muted-foreground mb-3">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {job.startDate} ~ {job.endDate}
                      </span>
                      {job.stocksScanned != null && (
                        <span>扫描 {job.stocksScanned} 只股票</span>
                      )}
                      {job.totalTrades != null && (
                        <span>{job.totalTrades} 笔交易</span>
                      )}
                      <span>{new Date(job.createdAt).toLocaleString('zh-CN')}</span>
                    </div>

                    {/* 运行中进度 */}
                    {isRunning && (
                      <div className="flex items-center gap-2 text-xs text-blue-400">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        进度: {job.progress}%
                        <div className="flex-1 max-w-32 bg-muted rounded-full h-1">
                          <div className="bg-blue-400 h-1 rounded-full transition-all" style={{ width: `${job.progress}%` }} />
                        </div>
                      </div>
                    )}

                    {/* 完成后统计 */}
                    {isCompleted && (
                      <div className="space-y-2">
                        {/* 资金行：初始→期末，收益率+金额 */}
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-muted-foreground">初始:</span>
                            <span className="text-sm font-mono-num text-foreground">${job.initialCapital.toLocaleString()}</span>
                          </div>
                          <span className="text-muted-foreground text-xs">→</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-muted-foreground">期末:</span>
                            <span className={`text-sm font-bold font-mono-num ${(totalReturn ?? 0) >= 0 ? 'profit-text' : 'loss-text'}`}>
                              {job.finalCapital != null
                                ? `$${job.finalCapital.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
                                : `$${(job.initialCapital * (1 + (totalReturn ?? 0) / 100)).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
                              }
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            {(totalReturn ?? 0) >= 0 ? (
                              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <TrendingDown className="w-3.5 h-3.5 text-red-400" />
                            )}
                            <span className={`text-sm font-bold font-mono-num ${(totalReturn ?? 0) >= 0 ? 'profit-text' : 'loss-text'}`}>
                              {fmtPct(totalReturn)}
                            </span>
                            {job.totalReturnAmount != null && (
                              <span className={`text-xs font-mono-num ml-1 ${(job.totalReturnAmount ?? 0) >= 0 ? 'profit-text' : 'loss-text'}`}>
                                ({(job.totalReturnAmount ?? 0) >= 0 ? '+' : ''}${Math.abs(job.totalReturnAmount).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})})
                              </span>
                            )}
                          </div>
                        </div>
                        {/* 指标行 */}
                        <div className="flex flex-wrap gap-3">
                          <div className="flex items-center gap-1.5">
                            <BarChart2 className="w-3.5 h-3.5 text-blue-400" />
                            <span className="text-xs text-muted-foreground">SPY:</span>
                            <span className={`text-sm font-bold font-mono-num ${(benchmarkReturn ?? 0) >= 0 ? 'profit-text' : 'loss-text'}`}>
                              {fmtPct(benchmarkReturn)}
                            </span>
                          </div>
                          {alpha != null && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-muted-foreground">超额:</span>
                              <span className={`text-sm font-bold font-mono-num ${alpha >= 0 ? 'profit-text' : 'loss-text'}`}>
                                {fmtPct(alpha)}
                              </span>
                            </div>
                          )}
                          {job.maxDrawdown != null && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-muted-foreground">最大回撤:</span>
                              <span className="text-sm font-mono-num text-orange-400">-{job.maxDrawdown.toFixed(2)}%</span>
                            </div>
                          )}
                          {job.winRate != null && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-muted-foreground">胜率:</span>
                              <span className="text-sm font-mono-num text-foreground">{job.winRate.toFixed(1)}%</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 失败信息 */}
                    {isFailed && (
                      <div className="flex items-center gap-1.5 text-xs text-red-400">
                        <AlertTriangle className="w-3 h-3" />
                        回测失败
                      </div>
                    )}
                  </div>

                  {/* 右侧操作 */}
                  <div className="flex items-center gap-2 sm:shrink-0">
                    {isCompleted && (
                      <Link href="/compare">
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                          <GitCompare className="w-3 h-3" />
                          对比
                        </Button>
                      </Link>
                    )}
                    <Link href={`/backtest/${job.id}`}>
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                        <ExternalLink className="w-3 h-3" />
                        {isRunning ? '查看进度' : '查看报告'}
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-destructive h-8 w-8 p-0"
                      disabled={deletingId === job.id}
                      onClick={() => {
                        if (confirm(`确认删除回测「${job.name}」？此操作不可撤销。`)) {
                          setDeletingId(job.id);
                          deleteJob.mutate({ jobId: job.id });
                        }
                      }}
                    >
                      {deletingId === job.id ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
