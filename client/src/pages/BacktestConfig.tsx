import { useState } from 'react';
import { useLocation } from 'wouter';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { getLoginUrl } from '@/const';
import { toast } from 'sonner';
import { Zap, Info, TrendingUp, Shield, Flame, Settings2, ChevronRight, Database, Calendar, DollarSign, Lock } from 'lucide-react';
import { Switch } from '@/components/ui/switch';

const STRATEGY_OPTIONS = [
  { value: 'classic', label: '经典策略', buy: 60, sell: 40, icon: TrendingUp, desc: '平衡风险与收益，适合大多数投资者', color: 'border-blue-500/50 bg-blue-500/5 hover:border-blue-500' },
  { value: 'aggressive', label: '激进策略', buy: 50, sell: 30, icon: Flame, desc: '低阈值买入，追求更多交易机会', color: 'border-yellow-500/50 bg-yellow-500/5 hover:border-yellow-500' },
  { value: 'conservative', label: '保守策略', buy: 70, sell: 50, icon: Shield, desc: '高阈值过滤，减少误判，稳健为主', color: 'border-emerald-500/50 bg-emerald-500/5 hover:border-emerald-500' },
  { value: 'custom', label: '自定义策略', buy: null, sell: null, icon: Settings2, desc: '自由设定买卖阈值，完全自主控制', color: 'border-purple-500/50 bg-purple-500/5 hover:border-purple-500' },
];

const MARKET_CAP_OPTIONS = [
  { value: 'all', label: '无限制', desc: '所有市值股票' },
  { value: '1b', label: '10亿美元以上', desc: '小盘股以上' },
  { value: '10b', label: '100亿美元以上', desc: '中盘股以上' },
  { value: '100b', label: '1000亿美元以上', desc: '大盘股' },
  { value: '500b', label: '5000亿美元以上', desc: '超大盘股' },
];

export default function BacktestConfig() {
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();

  const [name, setName] = useState(`回测_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '')}`);
  const [strategy, setStrategy] = useState('classic');
  const [buyThreshold, setBuyThreshold] = useState(60);
  const [sellThreshold, setSellThreshold] = useState(40);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [marketCapFilter, setMarketCapFilter] = useState('all');
  const [initialCapital, setInitialCapital] = useState(100000);
  const [positionSize, setPositionSize] = useState(10);
  const [enableStopLoss, setEnableStopLoss] = useState(false);
  const [stopLoss, setStopLoss] = useState(8);
  const [enableTakeProfit, setEnableTakeProfit] = useState(false);
  const [takeProfit, setTakeProfit] = useState(25);

  const stockCount = trpc.stocks.count.useQuery({ marketCapFilter: marketCapFilter as any });
  const createBacktest = trpc.backtest.create.useMutation({
    onSuccess: (data) => {
      toast.success('回测任务已在后台启动！可以继续浏览，完成后会自动提示。', { duration: 5000 });
      navigate('/history');
    },
    onError: (err) => {
      toast.error(`创建失败: ${err.message}`);
    },
  });

  const handleStrategyChange = (val: string) => {
    setStrategy(val);
    const preset = STRATEGY_OPTIONS.find(s => s.value === val);
    if (preset?.buy !== null && preset?.sell !== null) {
      setBuyThreshold(preset!.buy!);
      setSellThreshold(preset!.sell!);
    }
  };

  const handleSubmit = () => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
      return;
    }
    if (new Date(startDate) >= new Date(endDate)) {
      toast.error('开始日期必须早于结束日期');
      return;
    }
    if (buyThreshold <= sellThreshold) {
      toast.error('买入阈值必须高于卖出阈值');
      return;
    }
    createBacktest.mutate({
      name,
      strategy: strategy as any,
      buyThreshold,
      sellThreshold,
      startDate,
      endDate,
      marketCapFilter: marketCapFilter as any,
      initialCapital,
      positionSize,
      stopLoss: enableStopLoss ? stopLoss : null,
      takeProfit: enableTakeProfit ? takeProfit : null,
    });
  };

  return (
    <Layout>
      <div className="container py-6 sm:py-8 max-w-4xl">
        {/* 标题 */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground mb-1">新建回测</h1>
          <p className="text-muted-foreground text-sm">配置回测参数，系统将自动扫描股票池并生成完整报告</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* 左侧主配置 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 基本信息 */}
            <div className="p-5 rounded-lg border border-border bg-card">
              <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-primary" />
                基本信息
              </h2>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm text-muted-foreground mb-1.5 block">回测名称</Label>
                  <Input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="输入回测名称"
                    className="bg-input border-border"
                  />
                </div>
              </div>
            </div>

            {/* 时间范围 */}
            <div className="p-5 rounded-lg border border-border bg-card">
              <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                回测时间范围
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm text-muted-foreground mb-1.5 block">开始日期</Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="bg-input border-border"
                  />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground mb-1.5 block">结束日期</Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="bg-input border-border"
                  />
                </div>
              </div>
              {/* 快捷选择 */}
              <div className="flex flex-wrap gap-2 mt-3">
                {[
                  { label: '近3个月', months: 3 },
                  { label: '近6个月', months: 6 },
                  { label: '近1年', months: 12 },
                  { label: '近2年', months: 24 },
                  { label: '近3年', months: 36 },
                ].map(opt => (
                  <button
                    key={opt.label}
                    onClick={() => {
                      const end = new Date();
                      const start = new Date();
                      start.setMonth(start.getMonth() - opt.months);
                      setStartDate(start.toISOString().split('T')[0]);
                      setEndDate(end.toISOString().split('T')[0]);
                    }}
                    className="text-xs px-2.5 py-1 rounded border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 策略选择 */}
            <div className="p-5 rounded-lg border border-border bg-card">
              <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                交易策略
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {STRATEGY_OPTIONS.map(opt => {
                  const Icon = opt.icon;
                  const isSelected = strategy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleStrategyChange(opt.value)}
                      className={`p-3 rounded-lg border text-left transition-all ${opt.color} ${isSelected ? 'ring-1 ring-primary' : ''}`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="w-3.5 h-3.5 text-foreground" />
                        <span className="font-medium text-sm text-foreground">{opt.label}</span>
                      </div>
                      {opt.buy !== null && (
                        <div className="flex gap-2 text-xs mb-1">
                          <span className="text-emerald-400">买入≥{opt.buy}</span>
                          <span className="text-red-400">卖出≤{opt.sell}</span>
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              {/* 阈值调节 */}
              <div className="space-y-4 p-4 rounded-lg bg-muted/30 border border-border">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm text-muted-foreground">买入阈值</Label>
                    <span className="text-emerald-400 font-bold font-mono-num text-sm">{buyThreshold} 分</span>
                  </div>
                  <Slider
                    value={[buyThreshold]}
                    onValueChange={([v]) => { setBuyThreshold(v); if (v !== 60 || sellThreshold !== 40) setStrategy('custom'); }}
                    min={30} max={90} step={5}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>30（宽松）</span><span>90（严格）</span>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm text-muted-foreground">卖出阈值</Label>
                    <span className="text-red-400 font-bold font-mono-num text-sm">{sellThreshold} 分</span>
                  </div>
                  <Slider
                    value={[sellThreshold]}
                    onValueChange={([v]) => { setSellThreshold(v); if (v !== 40 || buyThreshold !== 60) setStrategy('custom'); }}
                    min={10} max={70} step={5}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground mt-1">
                    <span>10（宽松）</span><span>70（严格）</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 止损止盈 */}
            <div className="p-5 rounded-lg border border-border bg-card">
              <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary" />
                止损止盈
                <span className="ml-auto text-xs text-muted-foreground font-normal">可选，不启用则仅用评分卖出</span>
              </h2>
              <div className="space-y-4">
                {/* 止损 */}
                <div className="p-3 rounded-lg border border-border bg-muted/20">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">固定止损</p>
                      <p className="text-xs text-muted-foreground">买入后跌幅达到阈值时自动卖出</p>
                    </div>
                    <Switch checked={enableStopLoss} onCheckedChange={setEnableStopLoss} />
                  </div>
                  {enableStopLoss && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-sm text-muted-foreground">止损百分比</Label>
                        <span className="text-red-400 font-bold font-mono-num text-sm">-{stopLoss}%</span>
                      </div>
                      <Slider
                        value={[stopLoss]}
                        onValueChange={([v]) => setStopLoss(v)}
                        min={2} max={30} step={1}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>-2%（严格）</span><span>-30%（宽松）</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {[5, 8, 10, 15, 20].map(v => (
                          <button key={v} onClick={() => setStopLoss(v)}
                            className={`text-xs px-2 py-0.5 rounded border transition-colors ${
                              stopLoss === v ? 'border-red-500 text-red-400 bg-red-500/10' : 'border-border text-muted-foreground hover:border-red-500/50'
                            }`}>
                            -{v}%
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 止盈 */}
                <div className="p-3 rounded-lg border border-border bg-muted/20">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">目标止盈</p>
                      <p className="text-xs text-muted-foreground">买入后涨幅达到阈值时自动卖出</p>
                    </div>
                    <Switch checked={enableTakeProfit} onCheckedChange={setEnableTakeProfit} />
                  </div>
                  {enableTakeProfit && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-sm text-muted-foreground">止盈百分比</Label>
                        <span className="text-emerald-400 font-bold font-mono-num text-sm">+{takeProfit}%</span>
                      </div>
                      <Slider
                        value={[takeProfit]}
                        onValueChange={([v]) => setTakeProfit(v)}
                        min={5} max={100} step={5}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>+5%（保守）</span><span>+100%（进取）</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {[15, 20, 25, 30, 50].map(v => (
                          <button key={v} onClick={() => setTakeProfit(v)}
                            className={`text-xs px-2 py-0.5 rounded border transition-colors ${
                              takeProfit === v ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10' : 'border-border text-muted-foreground hover:border-emerald-500/50'
                            }`}>
                            +{v}%
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 市値筛选 */}
            <div className="p-5 rounded-lg border border-border bg-card">
              <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Database className="w-4 h-4 text-primary" />
                股票池筛选
                <span className="ml-auto text-xs text-muted-foreground font-normal">
                  当前: <span className="text-primary font-medium">{stockCount.data?.count ?? '...'}</span> 只股票
                </span>
              </h2>
              <div className="grid grid-cols-1 gap-2">
                {MARKET_CAP_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setMarketCapFilter(opt.value)}
                    className={`flex items-center justify-between p-3 rounded-lg border text-left transition-all ${
                      marketCapFilter === opt.value
                        ? 'border-primary bg-primary/10 text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground'
                    }`}
                  >
                    <div>
                      <span className="font-medium text-sm">{opt.label}</span>
                      <span className="text-xs text-muted-foreground ml-2">{opt.desc}</span>
                    </div>
                    {marketCapFilter === opt.value && <ChevronRight className="w-4 h-4 text-primary" />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 右侧资金配置 + 提交 */}
          <div className="space-y-4">
            {/* 资金配置 */}
            <div className="p-5 rounded-lg border border-border bg-card">
              <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" />
                资金配置
              </h2>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm text-muted-foreground mb-1.5 block">初始资金 (美元)</Label>
                  <Input
                    type="number"
                    value={initialCapital}
                    onChange={e => setInitialCapital(Number(e.target.value))}
                    min={1000}
                    className="bg-input border-border font-mono-num"
                  />
                  <div className="flex flex-wrap gap-2 mt-2">
                    {[10000, 50000, 100000, 500000].map(v => (
                      <button
                        key={v}
                        onClick={() => setInitialCapital(v)}
                        className="text-xs px-2 py-1 rounded border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
                      >
                        ${(v / 1000).toFixed(0)}K
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm text-muted-foreground">单笔仓位比例</Label>
                    <span className="text-primary font-bold font-mono-num text-sm">{positionSize}%</span>
                  </div>
                  <Slider
                    value={[positionSize]}
                    onValueChange={([v]) => setPositionSize(v)}
                    min={5} max={50} step={5}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    最多同时持有 {Math.floor(100 / positionSize)} 只股票
                  </p>
                </div>
              </div>
            </div>

            {/* 回测摘要 */}
            <div className="p-5 rounded-lg border border-primary/30 bg-primary/5">
              <h2 className="font-semibold text-foreground mb-3 text-sm">回测配置摘要</h2>
              <div className="space-y-2 text-xs">
                {[
                  { label: '时间范围', value: `${startDate} ~ ${endDate}` },
                  { label: '策略', value: STRATEGY_OPTIONS.find(s => s.value === strategy)?.label ?? strategy },
                  { label: '买入阈值', value: `${buyThreshold} 分` },
                  { label: '卖出阈值', value: `${sellThreshold} 分` },
                  { label: '股票池', value: `${stockCount.data?.count ?? '...'} 只` },
                  { label: '初始资金', value: `$${initialCapital.toLocaleString()}` },
                  { label: '单笔仓位', value: `${positionSize}%` },
                ].map(item => (
                  <div key={item.label} className="flex justify-between">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="text-foreground font-medium">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 提示 */}
            <div className="p-3 rounded-lg border border-border bg-muted/20 flex gap-2">
              <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                回测过程需要从 Yahoo Finance 获取历史数据，股票越多、时间越长，耗时越久。建议先用较短时间范围测试。
              </p>
            </div>

            {/* 提交按钮 */}
            <Button
              className="w-full gap-2"
              size="lg"
              onClick={handleSubmit}
              disabled={createBacktest.isPending}
            >
              {createBacktest.isPending ? (
                <>
                  <span className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
                  创建中...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  开始回测
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
