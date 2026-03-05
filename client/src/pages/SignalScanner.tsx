import { useState } from 'react';
import Layout from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/_core/hooks/useAuth';
import { getLoginUrl } from '@/const';
import { toast } from 'sonner';
import {
  TrendingUp, TrendingDown, Eye, Scan, Clock, BarChart2,
  ChevronDown, ChevronUp, RefreshCw, AlertCircle
} from 'lucide-react';

const MARKET_CAP_OPTIONS = [
  { value: 'all', label: '无限制' },
  { value: '1b', label: '10亿+' },
  { value: '10b', label: '100亿+' },
  { value: '100b', label: '1000亿+' },
  { value: '500b', label: '5000亿+' },
];

interface SignalResult {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  totalScore: number;
  ladderScore: number;
  cdScore: number;
  chanLunScore: number;
  momentumScore: number;
  signal: 'buy' | 'sell' | 'watch' | 'neutral';
  reasons: string[];
  scannedAt: string;
}

function ScoreBar({ score, max = 40, color }: { score: number; max?: number; color: string }) {
  const pct = Math.min(100, (score / max) * 100);
  return (
    <div className="w-full bg-muted/40 rounded-full h-1.5">
      <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function SignalCard({ item, expanded, onToggle }: { item: SignalResult; expanded: boolean; onToggle: () => void }) {
  const signalConfig = {
    buy: { label: '买入信号', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', border: 'border-emerald-500/30', icon: TrendingUp, iconColor: 'text-emerald-400' },
    sell: { label: '卖出信号', color: 'bg-red-500/20 text-red-400 border-red-500/30', border: 'border-red-500/30', icon: TrendingDown, iconColor: 'text-red-400' },
    watch: { label: '关注', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', border: 'border-yellow-500/30', icon: Eye, iconColor: 'text-yellow-400' },
    neutral: { label: '中性', color: 'bg-muted/50 text-muted-foreground border-border', border: 'border-border', icon: BarChart2, iconColor: 'text-muted-foreground' },
  };
  const cfg = signalConfig[item.signal];
  const Icon = cfg.icon;

  return (
    <div className={`rounded-lg border ${cfg.border} bg-card overflow-hidden transition-all`}>
      <div className="p-3 sm:p-4 cursor-pointer" onClick={onToggle}>
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.color}`}>
            <Icon className={`w-4 h-4 ${cfg.iconColor}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-foreground font-mono-num">{item.symbol}</span>
              <span className="text-xs text-muted-foreground truncate">{item.name}</span>
              <Badge variant="outline" className={`text-xs ${cfg.color} ml-auto`}>{cfg.label}</Badge>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs text-muted-foreground">{item.sector}</span>
              <span className="text-xs font-mono-num text-foreground">${item.price.toFixed(2)}</span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className={`text-xl font-bold font-mono-num ${
              item.totalScore >= 60 ? 'text-emerald-400' :
              item.totalScore <= 40 ? 'text-red-400' : 'text-yellow-400'
            }`}>{item.totalScore.toFixed(0)}</div>
            <div className="text-xs text-muted-foreground">综合分</div>
          </div>
          <div className="shrink-0 text-muted-foreground">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </div>

      {expanded && (
        <div className="px-3 sm:px-4 pb-4 border-t border-border pt-3 space-y-3">
          {/* 指标分项 */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: '梯子穿越', score: item.ladderScore, max: 40, color: 'bg-blue-500' },
              { label: '禅动CD', score: item.cdScore, max: 30, color: 'bg-purple-500' },
              { label: '缠论分型', score: item.chanLunScore, max: 20, color: 'bg-orange-500' },
              { label: '买卖动能', score: item.momentumScore, max: 10, color: 'bg-cyan-500' },
            ].map(ind => (
              <div key={ind.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{ind.label}</span>
                  <span className="font-mono-num text-foreground">{ind.score.toFixed(0)}/{ind.max}</span>
                </div>
                <ScoreBar score={ind.score} max={ind.max} color={ind.color} />
              </div>
            ))}
          </div>

          {/* 触发原因 */}
          {item.reasons.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-1.5">触发信号：</p>
              <div className="flex flex-wrap gap-1.5">
                {item.reasons.map((r, i) => (
                  <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SignalScanner() {
  const { isAuthenticated } = useAuth();
  const [marketCapFilter, setMarketCapFilter] = useState('all');
  const [buyThreshold, setBuyThreshold] = useState(60);
  const [sellThreshold, setSellThreshold] = useState(40);
  const [maxStocks, setMaxStocks] = useState(60);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'buy' | 'sell' | 'watch'>('buy');

  const scanMutation = trpc.signals.scan.useMutation({
    onError: (err) => toast.error(`扫描失败: ${err.message}`),
  });

  const handleScan = () => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl();
      return;
    }
    scanMutation.mutate({ marketCapFilter: marketCapFilter as any, buyThreshold, sellThreshold, maxStocks });
  };

  const result = scanMutation.data;
  const isScanning = scanMutation.isPending;

  const tabData = result ? {
    buy: result.buySignals,
    sell: result.sellSignals,
    watch: result.watchSignals,
  } : { buy: [], sell: [], watch: [] };

  const currentList = tabData[activeTab];

  return (
    <Layout>
      <div className="container py-6 sm:py-8 max-w-5xl">
        {/* 标题 */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-1 flex items-center gap-2">
            <Scan className="w-6 h-6 text-primary" />
            今日信号扫描
          </h1>
          <p className="text-muted-foreground text-sm">实时扫描股票池，筛选当前达到买入/卖出阈值的个股，无需等待完整回测</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* 左侧配置 */}
          <div className="lg:col-span-1 space-y-4">
            <div className="p-4 rounded-lg border border-border bg-card space-y-4">
              <h2 className="font-semibold text-foreground text-sm">扫描配置</h2>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">市值筛选</Label>
                <Select value={marketCapFilter} onValueChange={setMarketCapFilter}>
                  <SelectTrigger className="bg-input border-border text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MARKET_CAP_OPTIONS.map(o => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-xs text-muted-foreground">买入阈值</Label>
                  <span className="text-xs text-emerald-400 font-mono-num font-bold">{buyThreshold}分</span>
                </div>
                <Slider value={[buyThreshold]} onValueChange={([v]) => setBuyThreshold(v)} min={30} max={90} step={5} />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-xs text-muted-foreground">卖出阈值</Label>
                  <span className="text-xs text-red-400 font-mono-num font-bold">{sellThreshold}分</span>
                </div>
                <Slider value={[sellThreshold]} onValueChange={([v]) => setSellThreshold(v)} min={10} max={70} step={5} />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <Label className="text-xs text-muted-foreground">扫描股票数</Label>
                  <span className="text-xs text-primary font-mono-num font-bold">{maxStocks}只</span>
                </div>
                <Slider value={[maxStocks]} onValueChange={([v]) => setMaxStocks(v)} min={10} max={100} step={10} />
                <p className="text-xs text-muted-foreground mt-1">数量越多耗时越长</p>
              </div>

              <Button className="w-full gap-2" onClick={handleScan} disabled={isScanning}>
                {isScanning ? (
                  <><RefreshCw className="w-4 h-4 animate-spin" />扫描中...</>
                ) : (
                  <><Scan className="w-4 h-4" />开始扫描</>
                )}
              </Button>
            </div>

            {/* 扫描结果统计 */}
            {result && (
              <div className="p-4 rounded-lg border border-border bg-card space-y-2">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">扫描结果</h3>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">扫描股票</span>
                    <span className="font-mono-num text-foreground">{result.totalScanned} 只</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-emerald-400">买入信号</span>
                    <span className="font-mono-num text-emerald-400 font-bold">{result.buySignals.length} 只</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-red-400">卖出信号</span>
                    <span className="font-mono-num text-red-400 font-bold">{result.sellSignals.length} 只</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-yellow-400">关注</span>
                    <span className="font-mono-num text-yellow-400 font-bold">{result.watchSignals.length} 只</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground pt-1 border-t border-border">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />耗时</span>
                    <span className="font-mono-num">{(result.scanTime / 1000).toFixed(1)}s</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 右侧结果列表 */}
          <div className="lg:col-span-3">
            {!result && !isScanning && (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <Scan className="w-12 h-12 text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground">点击「开始扫描」对股票池进行实时信号检测</p>
                <p className="text-xs text-muted-foreground/60 mt-1">扫描 60 只股票约需 30-60 秒</p>
              </div>
            )}

            {isScanning && (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <RefreshCw className="w-10 h-10 text-primary animate-spin mb-4" />
                <p className="text-foreground font-medium">正在扫描股票池...</p>
                <p className="text-xs text-muted-foreground mt-1">正在获取行情数据并计算指标评分，请稍候</p>
              </div>
            )}

            {result && !isScanning && (
              <>
                {/* Tab 切换 */}
                <div className="flex gap-1 mb-4 p-1 bg-muted/30 rounded-lg border border-border w-fit">
                  {([
                    { key: 'buy', label: `买入信号 (${result.buySignals.length})`, color: 'text-emerald-400' },
                    { key: 'sell', label: `卖出信号 (${result.sellSignals.length})`, color: 'text-red-400' },
                    { key: 'watch', label: `关注 (${result.watchSignals.length})`, color: 'text-yellow-400' },
                  ] as const).map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                        activeTab === tab.key
                          ? `bg-card ${tab.color} shadow-sm`
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {currentList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-center">
                    <AlertCircle className="w-8 h-8 text-muted-foreground/30 mb-2" />
                    <p className="text-muted-foreground text-sm">
                      {activeTab === 'buy' ? `当前无股票达到买入阈值（${buyThreshold}分）` :
                       activeTab === 'sell' ? `当前无股票低于卖出阈值（${sellThreshold}分）` :
                       '当前无关注股票'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {currentList.map(item => (
                      <SignalCard
                        key={item.symbol}
                        item={item}
                        expanded={expandedId === item.symbol}
                        onToggle={() => setExpandedId(expandedId === item.symbol ? null : item.symbol)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
