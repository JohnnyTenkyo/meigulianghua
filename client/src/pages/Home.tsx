import { useState } from 'react';
import { Link } from 'wouter';
import { TrendingUp, Database, Zap, ArrowRight, Activity, RefreshCw, Star, BarChart2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/_core/hooks/useAuth';
import { getLoginUrl } from '@/const';
import Layout from '@/components/Layout';
import { trpc } from '@/lib/trpc';

function fmtScore(v: number) {
  return v.toFixed(1);
}

function ScoreBar({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, score));
  const color = score >= 70 ? 'bg-emerald-500' : score >= 55 ? 'bg-yellow-500' : 'bg-blue-500';
  return (
    <div className="w-full bg-muted rounded-full h-1.5">
      <div className={`${color} h-1.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function SignalBadge({ signal }: { signal: string }) {
  if (signal === 'buy') return <Badge className="text-xs bg-emerald-500/20 text-emerald-400 border-emerald-500/30">买入</Badge>;
  if (signal === 'sell') return <Badge className="text-xs bg-red-500/20 text-red-400 border-red-500/30">卖出</Badge>;
  return <Badge className="text-xs bg-yellow-500/20 text-yellow-400 border-yellow-500/30">关注</Badge>;
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  // 股票池总数
  const countQuery = trpc.stocks.count.useQuery({ marketCapFilter: 'all' });

   // 首页 Top10 推荐（仅扫描大市値，速度快）
  const [forceRefresh, setForceRefresh] = useState(false);
  const topStocksQuery = trpc.home.topStocks.useQuery(
    { forceRefresh },
    {
      staleTime: 30 * 60 * 1000, // 30分钟前端缓存（后端已有 1h 缓存）
      retry: 1,
    }
  );
  const handleRefresh = () => {
    setForceRefresh(true);
    topStocksQuery.refetch().finally(() => setForceRefresh(false));
  };

  const topStocks = topStocksQuery.data?.stocks ?? [];
  const isLoading = topStocksQuery.isLoading;

  return (
    <Layout>
      {/* Hero 区域 */}
      <section className="border-b border-border bg-card/30">
        <div className="container py-10 md:py-14">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-3">
              <Badge variant="outline" className="text-xs text-primary border-primary/30">
                量化回测平台
              </Badge>
              <Badge variant="outline" className="text-xs text-muted-foreground">
                <Database className="w-3 h-3 mr-1" />
                {countQuery.data?.count ?? '700'}+ 只股票
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-3 leading-tight">
              美股量化回测系统
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base mb-6 leading-relaxed">
              基于梯子穿越、禅动CD、缠论分型、买卖动能四大指标综合评分，
              自动回测策略有效性，生成完整交易报告与SPY大盘对比分析。
            </p>
            <div className="flex flex-wrap gap-3">
              {isAuthenticated ? (
                <>
                  <Link href="/backtest/new">
                    <Button size="lg" className="gap-2">
                      <Zap className="w-4 h-4" />
                      创建新回测
                    </Button>
                  </Link>
                  <Link href="/signals">
                    <Button size="lg" variant="outline" className="gap-2">
                      <Activity className="w-4 h-4" />
                      今日信号扫描
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Button size="lg" className="gap-2" onClick={() => window.location.href = getLoginUrl()}>
                    <Zap className="w-4 h-4" />
                    登录开始使用
                  </Button>
                  <Link href="/stocks">
                    <Button size="lg" variant="outline" className="gap-2">
                      <Database className="w-4 h-4" />
                      浏览股票池
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 每日 Top10 高分股票推荐 */}
      <section className="container py-8 md:py-10">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-400" />
              今日高分股票推荐
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              基于实时指标评分，自动筛选市值100亿+高分股票
              {topStocksQuery.data && (
                <span className="ml-2">
                  · 已扫描 {topStocksQuery.data.totalScanned} 只
                  {topStocksQuery.data.cachedAt ? (
                    <span className="ml-1 text-primary/60">· 缓存于 {new Date(topStocksQuery.data.cachedAt).toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit'})}</span>
                  ) : (
                    <span>· 耗时 {(topStocksQuery.data.scanTime / 1000).toFixed(1)}s</span>
                  )}
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2 sm:ml-auto">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={handleRefresh}
              disabled={isLoading}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              刷新
            </Button>
            <Link href="/signals">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <Activity className="w-3.5 h-3.5" />
                全量扫描
              </Button>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="p-4 rounded-lg border border-border bg-card animate-pulse">
                <div className="h-4 bg-muted rounded mb-2 w-16" />
                <div className="h-3 bg-muted rounded mb-3 w-24" />
                <div className="h-1.5 bg-muted rounded mb-2" />
                <div className="h-3 bg-muted rounded w-12" />
              </div>
            ))}
          </div>
        ) : topStocks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topStocks.map((stock, i) => (
              <div
                key={stock.symbol}
                className="p-4 rounded-lg border border-border bg-card hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between mb-1.5">
                  <div>
                    <span className="font-bold text-foreground font-mono-num text-sm">{stock.symbol}</span>
                    <span className="ml-1.5 text-xs text-muted-foreground">#{i + 1}</span>
                  </div>
                  <SignalBadge signal={stock.signal} />
                </div>
                <div className="text-xs text-muted-foreground mb-2 truncate">{stock.name}</div>
                <ScoreBar score={stock.totalScore} />
                <div className="flex items-center justify-between mt-2">
                  <span className={`text-lg font-bold font-mono-num ${stock.totalScore >= 70 ? 'score-high' : stock.totalScore >= 55 ? 'score-mid' : 'text-blue-400'}`}>
                    {fmtScore(stock.totalScore)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    ${stock.price.toFixed(2)}
                  </span>
                </div>
                {stock.reasons && stock.reasons.length > 0 && (
                  <div className="mt-2 text-xs text-muted-foreground truncate" title={stock.reasons.join('、')}>
                    {stock.reasons[0]}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : topStocksQuery.isError ? (
          <div className="p-8 rounded-lg border border-border bg-card text-center">
            <p className="text-muted-foreground text-sm">加载失败，请点击刷新重试</p>
          </div>
        ) : (
          <div className="p-8 rounded-lg border border-border bg-card text-center">
            <p className="text-muted-foreground text-sm">暂无高分股票，点击刷新扫描</p>
          </div>
        )}
      </section>

      {/* 指标评分体系 */}
      <section className="border-t border-border bg-card/30">
        <div className="container py-8 md:py-10">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-foreground">综合评分体系</h2>
              <p className="text-xs text-muted-foreground mt-0.5">四大指标加权评分，总分100分</p>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { name: '梯子穿越', weight: '40%', desc: '蓝梯穿越黄梯，30分钟+1小时多时间框架确认', color: 'bg-blue-500', textColor: 'text-blue-400' },
              { name: '禅动指标 CD', weight: '30%', desc: 'MACD金叉+底背离，日线+1小时双重验证', color: 'bg-emerald-500', textColor: 'text-emerald-400' },
              { name: '缠论分型', weight: '20%', desc: '底分型+底背离双重确认，精准捕捉底部', color: 'bg-yellow-500', textColor: 'text-yellow-400' },
              { name: '买卖动能', weight: '10%', desc: '黄线穿绿线，买入动能转强信号', color: 'bg-purple-500', textColor: 'text-purple-400' },
            ].map(ind => (
              <div key={ind.name} className="p-4 rounded-lg border border-border bg-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-foreground">{ind.name}</span>
                  <span className={`text-lg font-bold font-mono-num ${ind.textColor}`}>{ind.weight}</span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5 mb-2">
                  <div className={`${ind.color} h-1.5 rounded-full`} style={{ width: ind.weight }} />
                </div>
                <p className="text-xs text-muted-foreground">{ind.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      {!isAuthenticated && (
        <section className="border-t border-border">
          <div className="container py-8 md:py-10 text-center">
            <h2 className="text-lg sm:text-xl font-bold text-foreground mb-2">立即开始验证你的策略</h2>
            <p className="text-muted-foreground mb-5 text-sm">
              选择时间范围、策略参数，系统自动完成回测并生成详细报告
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Button size="lg" className="gap-2" onClick={() => window.location.href = getLoginUrl()}>
                <Zap className="w-4 h-4" />
                登录后开始
              </Button>
              <Link href="/stocks">
                <Button size="lg" variant="outline" className="gap-2">
                  <BarChart2 className="w-4 h-4" />
                  查看股票池
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
}
