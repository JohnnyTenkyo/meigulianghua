import { useState, useMemo } from 'react';
import Layout from '@/components/Layout';
import { trpc } from '@/lib/trpc';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Database, Filter } from 'lucide-react';

const MARKET_CAP_OPTIONS = [
  { value: 'all', label: '全部市值' },
  { value: '1b', label: '10亿美元以上' },
  { value: '10b', label: '100亿美元以上' },
  { value: '100b', label: '1000亿美元以上' },
  { value: '500b', label: '5000亿美元以上' },
];

const SECTOR_COLORS: Record<string, string> = {
  'Technology': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Finance': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Healthcare': 'bg-pink-500/20 text-pink-400 border-pink-500/30',
  'Energy': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'Consumer': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  'Industrial': 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  'Communication': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Crypto': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Quantum': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'AI': 'bg-violet-500/20 text-violet-400 border-violet-500/30',
  'EV': 'bg-lime-500/20 text-lime-400 border-lime-500/30',
  'Semiconductor': 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
  'Cloud': 'bg-sky-500/20 text-sky-400 border-sky-500/30',
  'Defense': 'bg-red-500/20 text-red-400 border-red-500/30',
};

function getSectorColor(sector: string) {
  for (const [key, color] of Object.entries(SECTOR_COLORS)) {
    if (sector.includes(key)) return color;
  }
  return 'bg-muted text-muted-foreground border-border';
}

const MARKET_CAP_LABEL: Record<string, string> = {
  'mega': '超大盘 >5000亿',
  'large': '大盘 >1000亿',
  'mid': '中盘 >100亿',
  'small': '小盘 >10亿',
  'micro': '微盘 <10亿',
};

export default function StockPool() {
  const [search, setSearch] = useState('');
  const [marketCapFilter, setMarketCapFilter] = useState('all');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;

  const stocksQuery = trpc.stocks.list.useQuery({
    marketCapFilter: marketCapFilter as any,
    sector: sectorFilter === 'all' ? undefined : sectorFilter,
    search: search || undefined,
  });

  const sectorsQuery = trpc.stocks.sectors.useQuery();

  const stocks = stocksQuery.data?.stocks ?? [];
  const total = stocksQuery.data?.total ?? 0;

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return stocks.slice(start, start + PAGE_SIZE);
  }, [stocks, page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <Layout>
      <div className="container py-8">
        {/* 标题 */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-1 flex items-center gap-2">
            <Database className="w-6 h-6 text-primary" />
            股票池
          </h1>
          <p className="text-muted-foreground text-sm">
            共 <span className="text-primary font-medium">{total}</span> 只股票，
            覆盖标普500、纳斯达克各行业龙头
          </p>
        </div>

        {/* 筛选器 */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 mb-6 p-4 rounded-lg border border-border bg-card">
          <div className="w-full sm:flex-1 sm:min-w-48">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="搜索股票代码或名称..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="pl-9 bg-input border-border"
              />
            </div>
          </div>
          <Select value={marketCapFilter} onValueChange={v => { setMarketCapFilter(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-44 bg-input border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MARKET_CAP_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sectorFilter} onValueChange={v => { setSectorFilter(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-44 bg-input border-border">
              <SelectValue placeholder="全部板块" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部板块</SelectItem>
              {(sectorsQuery.data ?? []).map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Filter className="w-3.5 h-3.5" />
            <span>筛选结果: <span className="text-foreground font-medium">{total}</span> 只</span>
          </div>
        </div>

        {/* 股票表格 */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm quant-table">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left">股票代码</th>
                  <th className="px-4 py-3 text-left">公司名称</th>
                  <th className="px-4 py-3 text-left">市值级别</th>
                  <th className="px-4 py-3 text-left">板块/主题</th>
                  <th className="px-4 py-3 text-left">来源</th>
                </tr>
              </thead>
              <tbody>
                {stocksQuery.isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                      加载中...
                    </td>
                  </tr>
                ) : paged.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                      没有找到匹配的股票
                    </td>
                  </tr>
                ) : paged.map((stock, i) => (
                  <tr key={stock.symbol} className="border-t border-border">
                    <td className="px-4 py-2.5">
                      <span className="font-bold text-primary font-mono-num">{stock.symbol}</span>
                    </td>
                    <td className="px-4 py-2.5 text-foreground text-sm">{stock.name}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant="outline" className="text-xs">
                        {stock.marketCap != null ? (MARKET_CAP_LABEL[String(stock.marketCap)] ?? `$${stock.marketCap}亿`) : '未知'}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {stock.sectors.slice(0, 3).map(s => (
                          <Badge key={s} variant="outline" className={`text-xs ${getSectorColor(s)}`}>
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="secondary" className="text-xs">
                        股票池
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <span className="text-xs text-muted-foreground">
                第 {(page - 1) * PAGE_SIZE + 1} - {Math.min(page * PAGE_SIZE, total)} 条，共 {total} 条
              </span>
              <div className="flex gap-1">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 text-xs rounded border border-border text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
                >
                  上一页
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`px-3 py-1 text-xs rounded border transition-colors ${p === page ? 'border-primary bg-primary/20 text-primary' : 'border-border text-muted-foreground hover:text-foreground'}`}
                    >
                      {p}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1 text-xs rounded border border-border text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
