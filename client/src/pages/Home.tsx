import { Link } from 'wouter';
import { BarChart2, TrendingUp, Database, Zap, Shield, ArrowRight, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/_core/hooks/useAuth';
import { getLoginUrl } from '@/const';
import Layout from '@/components/Layout';
import { trpc } from '@/lib/trpc';

const FEATURES = [
  {
    icon: BarChart2,
    title: '四大核心指标',
    desc: '梯子穿越、禅动指标(CD)、缠论分型、买卖动能，综合加权评分',
    color: 'text-blue-400',
    bg: 'bg-blue-400/10',
  },
  {
    icon: Database,
    title: '700+ 股票池',
    desc: '覆盖标普500、纳斯达克各行业龙头，量子、比特币、存储等主题板块',
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10',
  },
  {
    icon: Zap,
    title: '自动回测引擎',
    desc: '自定义时间范围，逐日扫描信号，自动触发买卖，记录完整交易明细',
    color: 'text-yellow-400',
    bg: 'bg-yellow-400/10',
  },
  {
    icon: TrendingUp,
    title: '多策略选择',
    desc: '经典(60/40)、激进(50/30)、保守(70/50)、自定义阈值四种策略',
    color: 'text-purple-400',
    bg: 'bg-purple-400/10',
  },
  {
    icon: Activity,
    title: '大盘对比分析',
    desc: '策略收益曲线与SPY大盘指数同步对比，直观评估超额收益',
    color: 'text-cyan-400',
    bg: 'bg-cyan-400/10',
  },
  {
    icon: Shield,
    title: '完整报告导出',
    desc: '买卖点、价格、盈亏、最大回撤、夏普比率，支持PDF/Excel导出',
    color: 'text-orange-400',
    bg: 'bg-orange-400/10',
  },
];

const STRATEGIES = [
  { name: '经典策略', buy: 60, sell: 40, desc: '平衡风险与收益', color: 'border-blue-500/40 bg-blue-500/5' },
  { name: '激进策略', buy: 50, sell: 30, desc: '追求高收益，承担更高风险', color: 'border-yellow-500/40 bg-yellow-500/5' },
  { name: '保守策略', buy: 70, sell: 50, desc: '严格过滤，降低误判率', color: 'border-emerald-500/40 bg-emerald-500/5' },
  { name: '自定义策略', buy: '?', sell: '?', desc: '自由设定买卖阈值', color: 'border-purple-500/40 bg-purple-500/5' },
];

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { data: stockCount } = trpc.stocks.count.useQuery({ marketCapFilter: 'all' });

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
        <div className="container py-12 md:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-medium mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              基于缠论 + 梯子指标的量化回测系统
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
              美股量化
              <span className="text-primary"> 自动回测</span>
              <br />验证你的交易策略
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground mb-7 max-w-2xl">
              基于梯子穿越、禅动指标、缠论分型、买卖动能四大核心指标，
              自动扫描 {stockCount?.count ?? '700+'} 只股票，
              生成完整的回测报告与大盘对比分析。
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link href="/backtest/new">
                  <Button size="lg" className="gap-2">
                    <Zap className="w-4 h-4" />
                    开始回测
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              ) : (
                <Button size="lg" className="gap-2" onClick={() => window.location.href = getLoginUrl()}>
                  <Zap className="w-4 h-4" />
                  登录开始回测
                  <ArrowRight className="w-4 h-4" />
                </Button>
              )}
              <Link href="/stocks">
                <Button variant="outline" size="lg" className="gap-2">
                  <Database className="w-4 h-4" />
                  查看股票池
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 统计数据 */}
      <section className="border-y border-border bg-card/50">
        <div className="container py-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: '股票池数量', value: `${stockCount?.count ?? '700+'}`, unit: '只' },
              { label: '核心指标', value: '4', unit: '个' },
              { label: '策略选择', value: '4', unit: '种' },
              { label: '数据来源', value: 'Yahoo', unit: 'Finance' },
            ].map(stat => (
              <div key={stat.label} className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-primary font-mono-num">{stat.value}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{stat.label} · {stat.unit}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 功能特性 */}
      <section className="container py-12 md:py-16">
        <div className="text-center mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">核心功能</h2>
          <p className="text-muted-foreground text-sm">专业量化回测，验证策略有效性</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(f => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="p-4 sm:p-5 rounded-lg border border-border bg-card hover:border-primary/30 transition-colors">
                <div className={`w-9 h-9 rounded-lg ${f.bg} flex items-center justify-center mb-3`}>
                  <Icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <h3 className="font-semibold text-foreground mb-1 text-sm sm:text-base">{f.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 指标说明 */}
      <section className="border-t border-border bg-card/30">
        <div className="container py-12 md:py-16">
          <div className="text-center mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">综合评分体系</h2>
            <p className="text-muted-foreground text-sm">四大指标加权评分，总分100分</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { name: '梯子穿越', weight: '40%', desc: '蓝梯穿越黄梯，30分钟+1小时多时间框架', color: 'bg-blue-500' },
              { name: '禅动指标 CD', weight: '30%', desc: 'MACD金叉+底背离，日线+1小时', color: 'bg-emerald-500' },
              { name: '缠论分型', weight: '20%', desc: '底分型+底背离双重确认', color: 'bg-yellow-500' },
              { name: '买卖动能', weight: '10%', desc: '黄线穿绿线，买入动能转强', color: 'bg-purple-500' },
            ].map(ind => (
              <div key={ind.name} className="p-4 rounded-lg border border-border bg-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm text-foreground">{ind.name}</span>
                  <span className="text-lg font-bold text-primary font-mono-num">{ind.weight}</span>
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

      {/* 策略选择 */}
      <section className="container py-12 md:py-16">
        <div className="text-center mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">四种交易策略</h2>
          <p className="text-muted-foreground text-sm">根据风险偏好选择合适的买卖阈值</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STRATEGIES.map(s => (
            <div key={s.name} className={`p-4 rounded-lg border ${s.color}`}>
              <h3 className="font-semibold text-foreground mb-3 text-sm sm:text-base">{s.name}</h3>
              <div className="flex gap-3 mb-2">
                <div className="flex-1 text-center p-2 rounded bg-background/50">
                  <div className="text-xs text-muted-foreground mb-0.5">买入分数</div>
                  <div className="text-lg font-bold text-emerald-400 font-mono-num">{s.buy}</div>
                </div>
                <div className="flex-1 text-center p-2 rounded bg-background/50">
                  <div className="text-xs text-muted-foreground mb-0.5">卖出分数</div>
                  <div className="text-lg font-bold text-red-400 font-mono-num">{s.sell}</div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-primary/5">
        <div className="container py-10 md:py-12 text-center">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-3">立即开始验证你的策略</h2>
          <p className="text-muted-foreground mb-6 text-sm">选择时间范围、策略参数，系统自动完成回测并生成详细报告</p>
          {isAuthenticated ? (
            <Link href="/backtest/new">
              <Button size="lg" className="gap-2">
                <Zap className="w-4 h-4" />
                创建新回测
              </Button>
            </Link>
          ) : (
            <Button size="lg" className="gap-2" onClick={() => window.location.href = getLoginUrl()}>
              <Zap className="w-4 h-4" />
              登录后开始
            </Button>
          )}
        </div>
      </section>
    </Layout>
  );
}
