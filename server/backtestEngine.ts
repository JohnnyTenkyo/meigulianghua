/**
 * 量化回测引擎
 * 支持多策略、市值筛选、自动买卖信号
 */

import { getDb } from './db';
import { backtestJobs, backtestTrades } from '../drizzle/schema';
import { eq } from 'drizzle-orm';
import { UNIQUE_STOCK_POOL, filterByMarketCap, type MarketCapFilter } from '../shared/stockPool';
import {
  scoreLadder, scoreCDSignal, scoreChanLun, scoreMomentum, calculateTotalScore,
  type Candle, type ScoreResult
} from './indicators';
import { fetchHistoricalCandles, fetchDailyPrices, fetchTradingDays, sleep } from './yahooFinance';

export interface BacktestConfig {
  jobId: number;
  strategy: 'classic' | 'aggressive' | 'conservative' | 'custom';
  buyThreshold: number;
  sellThreshold: number;
  startDate: string;
  endDate: string;
  marketCapFilter: MarketCapFilter;
  initialCapital: number;
  positionSize: number; // 每笔仓位比例 (%)
}

export interface EquityPoint {
  date: string;
  portfolioValue: number;
  benchmarkValue: number; // SPY归一化
  cash: number;
}

export interface TradeRecord {
  symbol: string;
  buyDate: string;
  buyPrice: number;
  buyScore: number;
  sellDate?: string;
  sellPrice?: number;
  sellScore?: number;
  quantity: number;
  investAmount: number;
  pnl?: number;
  pnlPercent?: number;
  holdingDays?: number;
  status: 'open' | 'closed';
}

export interface BacktestResult {
  totalReturn: number;
  maxDrawdown: number;
  winRate: number;
  sharpeRatio: number;
  totalTrades: number;
  benchmarkReturn: number;
  equityCurve: EquityPoint[];
  trades: TradeRecord[];
  stocksScanned: number;
}

// 策略阈值预设
export const STRATEGY_PRESETS = {
  classic: { buy: 60, sell: 40 },
  aggressive: { buy: 50, sell: 30 },
  conservative: { buy: 70, sell: 50 },
  custom: { buy: 60, sell: 40 }, // 由用户自定义
};

/**
 * 计算某只股票在某日的综合评分
 * 使用该日期前的历史数据计算指标
 */
async function calculateScoreForDate(
  symbol: string,
  date: string,
  candleCache: Map<string, { '30m': Candle[]; '1h': Candle[]; '1d': Candle[] }>
): Promise<ScoreResult | null> {
  try {
    const cached = candleCache.get(symbol);
    if (!cached) return null;

    // 过滤到该日期之前的数据（含当天收盘）
    const dateTs = new Date(date + 'T23:59:59Z').getTime() / 1000;
    const candles30m = cached['30m'].filter(c => c.time <= dateTs);
    const candles1h = cached['1h'].filter(c => c.time <= dateTs);
    const candlesDaily = cached['1d'].filter(c => c.time <= dateTs);

    if (candlesDaily.length < 5) return null;

    const lastCandle = candlesDaily[candlesDaily.length - 1];
    const price = lastCandle.close;

    const ladderScore = scoreLadder(candles30m, candles1h);
    const cdScore = scoreCDSignal(candlesDaily, candles1h);
    const chanLunScore = scoreChanLun(candlesDaily, candles1h);
    const momentumScore = scoreMomentum(candles30m, candles1h);

    return calculateTotalScore(symbol, ladderScore, cdScore, chanLunScore, momentumScore, price);
  } catch {
    return null;
  }
}

/**
 * 主回测函数
 */
export async function runBacktest(config: BacktestConfig): Promise<BacktestResult> {
  const db = await getDb();
  if (!db) throw new Error('数据库不可用');

  // 更新状态为运行中
  await db.update(backtestJobs)
    .set({ status: 'running', progress: 0 })
    .where(eq(backtestJobs.id, config.jobId));

  try {
    // 1. 筛选股票池
    const allStocks = filterByMarketCap(UNIQUE_STOCK_POOL, config.marketCapFilter);
    // 排除ETF（可选）和一些不适合技术分析的品种
    const stocks = allStocks.filter(s => !s.symbol.includes('.') && s.symbol.length <= 5);
    const symbols = stocks.map(s => s.symbol);

    await updateProgress(db, config.jobId, 5, symbols.length);

    // 2. 获取交易日列表
    const tradingDays = await fetchTradingDays(config.startDate, config.endDate);
    if (tradingDays.length === 0) throw new Error('无法获取交易日数据');

    // 3. 获取SPY基准数据
    const spyPrices = await fetchDailyPrices('SPY', config.startDate, config.endDate);
    const spyMap = new Map(spyPrices.map(p => [p.date, p.close]));
    const spyStart = spyPrices[0]?.close ?? 1;

    await updateProgress(db, config.jobId, 10, symbols.length);

    // 4. 预加载股票数据（分批，避免超时）
    const candleCache = new Map<string, { '30m': Candle[]; '1h': Candle[]; '1d': Candle[] }>();
    // 扩展数据范围以获取足够的历史数据计算指标
    const extendedStart = getExtendedStartDate(config.startDate, 90);

    const batchSize = 10;
    let loadedCount = 0;
    for (let i = 0; i < symbols.length; i += batchSize) {
      const batch = symbols.slice(i, i + batchSize);
      await Promise.allSettled(batch.map(async (symbol) => {
        try {
          const [candles30m, candles1h, candlesDaily] = await Promise.all([
            fetchHistoricalCandles(symbol, '30m', extendedStart, config.endDate),
            fetchHistoricalCandles(symbol, '1h', extendedStart, config.endDate),
            fetchHistoricalCandles(symbol, '1d', extendedStart, config.endDate),
          ]);
          if (candlesDaily.length > 0) {
            candleCache.set(symbol, { '30m': candles30m, '1h': candles1h, '1d': candlesDaily });
          }
        } catch {
          // 忽略单只股票失败
        }
      }));
      loadedCount += batch.length;
      const progress = 10 + Math.floor((loadedCount / symbols.length) * 40);
      await updateProgress(db, config.jobId, progress, symbols.length);
      await sleep(300); // 避免频率限制
    }

    const validSymbols = Array.from(candleCache.keys());

    // 5. 回测主循环
    let cash = config.initialCapital;
    const positions = new Map<string, { quantity: number; avgCost: number; buyDate: string; buyPrice: number; buyScore: number }>();
    const trades: TradeRecord[] = [];
    const equityCurve: EquityPoint[] = [];

    for (let dayIdx = 0; dayIdx < tradingDays.length; dayIdx++) {
      const date = tradingDays[dayIdx];

      // 计算当前持仓市值
      let positionValue = 0;
      for (const sym of Array.from(positions.keys())) {
        const pos = positions.get(sym)!;
        const cached = candleCache.get(sym);
        if (cached) {
          const dateTs = new Date(date + 'T23:59:59Z').getTime() / 1000;
          const dailyCandles = cached['1d'].filter(c => c.time <= dateTs);
          if (dailyCandles.length > 0) {
            positionValue += pos.quantity * dailyCandles[dailyCandles.length - 1].close;
          } else {
            positionValue += pos.quantity * pos.buyPrice;
          }
        }
      }

      const portfolioValue = cash + positionValue;
      const spyClose = spyMap.get(date) ?? spyStart;
      const benchmarkValue = config.initialCapital * (spyClose / spyStart);

      equityCurve.push({ date, portfolioValue, benchmarkValue, cash });

      // 扫描卖出信号（已持仓的股票）
      for (const sym of Array.from(positions.keys())) {
        const pos = positions.get(sym)!;
        const cached = candleCache.get(sym);
        if (!cached) continue;

        const dateTs = new Date(date + 'T23:59:59Z').getTime() / 1000;
        const candlesDaily = cached['1d'].filter(c => c.time <= dateTs);

        if (candlesDaily.length === 0) continue;

        const scoreResult = await calculateScoreForDate(sym, date, candleCache);
        if (!scoreResult) continue;

        // 卖出条件：综合评分低于卖出阈值
        if (scoreResult.totalScore < config.sellThreshold) {
          const sellPrice = scoreResult.price;
          const sellAmount = pos.quantity * sellPrice;
          cash += sellAmount;

          const pnl = sellAmount - pos.quantity * pos.avgCost;
          const pnlPercent = (pnl / (pos.quantity * pos.avgCost)) * 100;
          const holdingDays = Math.floor(
            (new Date(date).getTime() - new Date(pos.buyDate).getTime()) / (1000 * 60 * 60 * 24)
          );

          trades.push({
            symbol: sym,
            buyDate: pos.buyDate,
            buyPrice: pos.buyPrice,
            buyScore: pos.buyScore,
            sellDate: date,
            sellPrice,
            sellScore: scoreResult.totalScore,
            quantity: pos.quantity,
            investAmount: pos.quantity * pos.avgCost,
            pnl,
            pnlPercent,
            holdingDays,
            status: 'closed',
          });

          positions.delete(sym);
        }
      }

      // 扫描买入信号（未持仓的股票）
      const maxPositions = Math.floor(100 / config.positionSize); // 最大持仓数量
      if (positions.size < maxPositions) {
        const availableSymbols = validSymbols.filter(s => !positions.has(s));
        const scores: ScoreResult[] = [];

        for (const sym of availableSymbols) {
          const scoreResult = await calculateScoreForDate(sym, date, candleCache);
          if (scoreResult && scoreResult.totalScore >= config.buyThreshold) {
            scores.push(scoreResult);
          }
        }

        // 按分数排序，选最高分的买入
        scores.sort((a, b) => b.totalScore - a.totalScore);
        const slotsAvailable = maxPositions - positions.size;
        const toBuy = scores.slice(0, slotsAvailable);

        for (const scoreResult of toBuy) {
          const investAmount = portfolioValue * (config.positionSize / 100);
          if (investAmount > cash || investAmount < 100) continue;

          const quantity = investAmount / scoreResult.price;
          cash -= investAmount;

          positions.set(scoreResult.symbol, {
            quantity,
            avgCost: scoreResult.price,
            buyDate: date,
            buyPrice: scoreResult.price,
            buyScore: scoreResult.totalScore,
          });
        }
      }

      // 更新进度
      if (dayIdx % 5 === 0) {
        const progress = 50 + Math.floor((dayIdx / tradingDays.length) * 45);
        await updateProgress(db, config.jobId, progress, validSymbols.length);
      }
    }

    // 6. 强制平仓（回测结束时）
    const lastDay = tradingDays[tradingDays.length - 1];
    for (const sym of Array.from(positions.keys())) {
      const pos = positions.get(sym)!;
      const cached = candleCache.get(sym);
      if (!cached) continue;
      const dateTs = new Date(lastDay + 'T23:59:59Z').getTime() / 1000;
      const dailyCandles = cached['1d'].filter(c => c.time <= dateTs);
      if (dailyCandles.length === 0) continue;

      const sellPrice = dailyCandles[dailyCandles.length - 1].close;
      const sellAmount = pos.quantity * sellPrice;
      const pnl = sellAmount - pos.quantity * pos.avgCost;
      const pnlPercent = (pnl / (pos.quantity * pos.avgCost)) * 100;
      const holdingDays = Math.floor(
        (new Date(lastDay).getTime() - new Date(pos.buyDate).getTime()) / (1000 * 60 * 60 * 24)
      );

      trades.push({
        symbol: sym,
        buyDate: pos.buyDate,
        buyPrice: pos.buyPrice,
        buyScore: pos.buyScore,
        sellDate: lastDay,
        sellPrice,
        quantity: pos.quantity,
        investAmount: pos.quantity * pos.avgCost,
        pnl,
        pnlPercent,
        holdingDays,
        status: 'closed',
      });
    }

    // 7. 计算统计指标
    const finalValue = equityCurve[equityCurve.length - 1]?.portfolioValue ?? config.initialCapital;
    const totalReturn = ((finalValue - config.initialCapital) / config.initialCapital) * 100;

    const spyFinal = spyPrices[spyPrices.length - 1]?.close ?? spyStart;
    const benchmarkReturn = ((spyFinal - spyStart) / spyStart) * 100;

    const maxDrawdown = calculateMaxDrawdown(equityCurve.map(e => e.portfolioValue));
    const closedTrades = trades.filter(t => t.status === 'closed' && t.pnl !== undefined);
    const winTrades = closedTrades.filter(t => (t.pnl ?? 0) > 0);
    const winRate = closedTrades.length > 0 ? (winTrades.length / closedTrades.length) * 100 : 0;
    const sharpeRatio = calculateSharpeRatio(equityCurve.map(e => e.portfolioValue));

    // 8. 保存交易记录到数据库
    if (trades.length > 0) {
      const tradeInserts = trades.map(t => ({
        jobId: config.jobId,
        symbol: t.symbol,
        buyDate: t.buyDate,
        buyPrice: String(t.buyPrice.toFixed(4)),
        buyScore: t.buyScore ? String(t.buyScore.toFixed(2)) : null,
        sellDate: t.sellDate ?? null,
        sellPrice: t.sellPrice ? String(t.sellPrice.toFixed(4)) : null,
        sellScore: t.sellScore ? String(t.sellScore.toFixed(2)) : null,
        quantity: String(t.quantity.toFixed(4)),
        investAmount: String(t.investAmount.toFixed(2)),
        pnl: t.pnl !== undefined ? String(t.pnl.toFixed(2)) : null,
        pnlPercent: t.pnlPercent !== undefined ? String(t.pnlPercent.toFixed(4)) : null,
        holdingDays: t.holdingDays ?? null,
        status: t.status,
      }));

      // 分批插入
      const insertBatch = 50;
      for (let i = 0; i < tradeInserts.length; i += insertBatch) {
        await db.insert(backtestTrades).values(tradeInserts.slice(i, i + insertBatch) as any);
      }
    }

    // 9. 更新任务结果
    await db.update(backtestJobs).set({
      status: 'completed',
      progress: 100,
      totalReturn: String(totalReturn.toFixed(4)),
      maxDrawdown: String(maxDrawdown.toFixed(4)),
      winRate: String(winRate.toFixed(4)),
      sharpeRatio: String(sharpeRatio.toFixed(4)),
      totalTrades: trades.length,
      benchmarkReturn: String(benchmarkReturn.toFixed(4)),
      equityCurve: JSON.stringify(equityCurve),
      stocksScanned: validSymbols.length,
    }).where(eq(backtestJobs.id, config.jobId));

    return {
      totalReturn,
      maxDrawdown,
      winRate,
      sharpeRatio,
      totalTrades: trades.length,
      benchmarkReturn,
      equityCurve,
      trades,
      stocksScanned: validSymbols.length,
    };
  } catch (error: any) {
    await db.update(backtestJobs).set({
      status: 'failed',
      errorMessage: error.message,
    }).where(eq(backtestJobs.id, config.jobId));
    throw error;
  }
}

async function updateProgress(db: any, jobId: number, progress: number, stocksScanned: number) {
  await db.update(backtestJobs).set({ progress, stocksScanned }).where(eq(backtestJobs.id, jobId));
}

function getExtendedStartDate(startDate: string, daysBack: number): string {
  const d = new Date(startDate);
  d.setDate(d.getDate() - daysBack);
  return d.toISOString().split('T')[0];
}

function calculateMaxDrawdown(values: number[]): number {
  if (values.length === 0) return 0;
  let maxDrawdown = 0;
  let peak = values[0];
  for (const value of values) {
    if (value > peak) peak = value;
    const drawdown = ((peak - value) / peak) * 100;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;
  }
  return maxDrawdown;
}

function calculateSharpeRatio(values: number[]): number {
  if (values.length < 2) return 0;
  const returns: number[] = [];
  for (let i = 1; i < values.length; i++) {
    returns.push((values[i] - values[i - 1]) / values[i - 1]);
  }
  const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + Math.pow(b - avgReturn, 2), 0) / returns.length;
  const stdDev = Math.sqrt(variance);
  if (stdDev === 0) return 0;
  // 年化夏普比率（假设252个交易日）
  return (avgReturn / stdDev) * Math.sqrt(252);
}
