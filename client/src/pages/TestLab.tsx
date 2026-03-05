import { useMemo, useState } from 'react';
import Layout from '@/components/Layout';

function calculateFees(shares: number, price: number) {
  const amount = shares * price;
  const commission = Math.min(shares * 0.0039, amount * 0.005);
  const platform = Math.min(Math.max(shares * 0.004, 1), amount * 0.005);
  return {
    amount,
    commission,
    platform,
    total: commission + platform,
  };
}

const mockTrades = [
  { symbol: 'NVDA', side: 'BUY', date: '2025-01-08', price: 131.2, qty: 180 },
  { symbol: 'NVDA', side: 'SELL', date: '2025-02-03', price: 144.9, qty: 180 },
  { symbol: 'MSFT', side: 'BUY', date: '2025-03-11', price: 414.6, qty: 65 },
  { symbol: 'MSFT', side: 'SELL', date: '2025-04-19', price: 438.1, qty: 65 },
];

export default function TestLab() {
  const [shares, setShares] = useState(200);
  const [price, setPrice] = useState(50);

  const fee = useMemo(() => calculateFees(shares, price), [shares, price]);

  return (
    <Layout>
      <section className="container py-8 md:py-10 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">测试网页（策略与费率验证）</h1>
          <p className="text-sm text-muted-foreground mt-1">
            用于快速验证回测费用模型、交易明细展示和策略条件说明（测试环境页面）。
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <h2 className="font-semibold">交易费用测试器</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="space-y-1">
                <span className="text-muted-foreground">股数</span>
                <input
                  className="w-full rounded-md bg-background border border-border px-3 py-2"
                  type="number"
                  value={shares}
                  min={1}
                  onChange={(e) => setShares(Math.max(1, Number(e.target.value || 1)))}
                />
              </label>
              <label className="space-y-1">
                <span className="text-muted-foreground">成交价（USD）</span>
                <input
                  className="w-full rounded-md bg-background border border-border px-3 py-2"
                  type="number"
                  value={price}
                  min={0.01}
                  step={0.01}
                  onChange={(e) => setPrice(Math.max(0.01, Number(e.target.value || 0.01)))}
                />
              </label>
            </div>
            <div className="rounded-md bg-muted/40 p-3 text-sm space-y-1 font-mono-num">
              <div>交易额: ${fee.amount.toFixed(2)}</div>
              <div>佣金 (0.0039/股, 上限0.5%): ${fee.commission.toFixed(2)}</div>
              <div>平台费 (0.004/股, 最低$1, 上限0.5%): ${fee.platform.toFixed(2)}</div>
              <div className="font-semibold text-primary">总费用: ${fee.total.toFixed(2)}</div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <h2 className="font-semibold">测试策略说明（示例）</h2>
            <ul className="text-sm text-muted-foreground list-disc ml-5 space-y-1">
              <li>买入条件：综合评分 ≥ 60 且 ATR 趋势评分 ≥ 70。</li>
              <li>卖出条件：综合评分 &lt; 40，或触发止损 -8%、止盈 +25%。</li>
              <li>仓位管理：单笔仓位 20%，最多 5 个持仓。</li>
              <li>绩效目标：胜率 &gt; 50%，并跑赢 SPY / QQQ（1 年+）。</li>
            </ul>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded border border-border p-2">
                <div className="text-muted-foreground">测试胜率</div>
                <div className="text-emerald-400 text-lg font-semibold">56.4%</div>
              </div>
              <div className="rounded border border-border p-2">
                <div className="text-muted-foreground">超额收益</div>
                <div className="text-primary text-lg font-semibold">+12.1%</div>
              </div>
              <div className="rounded border border-border p-2">
                <div className="text-muted-foreground">最大回撤</div>
                <div className="text-yellow-400 text-lg font-semibold">-10.8%</div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4">
          <h2 className="font-semibold mb-3">回测交易明细（示例）</h2>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left py-2">日期</th>
                  <th className="text-left py-2">代码</th>
                  <th className="text-left py-2">方向</th>
                  <th className="text-right py-2">价格</th>
                  <th className="text-right py-2">数量</th>
                  <th className="text-right py-2">费用</th>
                </tr>
              </thead>
              <tbody>
                {mockTrades.map((t) => {
                  const f = calculateFees(t.qty, t.price);
                  return (
                    <tr key={`${t.symbol}-${t.side}-${t.date}`} className="border-b border-border/50">
                      <td className="py-2">{t.date}</td>
                      <td>{t.symbol}</td>
                      <td className={t.side === 'BUY' ? 'text-emerald-400' : 'text-red-400'}>{t.side}</td>
                      <td className="text-right font-mono-num">${t.price.toFixed(2)}</td>
                      <td className="text-right font-mono-num">{t.qty}</td>
                      <td className="text-right font-mono-num">${f.total.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </Layout>
  );
}
