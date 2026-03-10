/**
 * 量化回测引擎 v2
 * 修复：
 * 1. 纯日线数据回测（Yahoo Finance分钟数据有时间限制）
 * 2. 完善CD抄底多时间框架（日线/模拟4h/模拟2h）
 * 3. 梯子突破信号优化
 * 4. 确保产生买卖信号和交易记录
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
  stopLoss?: number | null;   // 止损百分比，如 8 表示 -8%，null 表示不启用
  takeProfit?: number | null; // 止盈百分比，如 25 表示 +25%，null 表示不启用
}

export interface EquityPoint {
  date: string;
  portfolioValue: number;
  benchmarkValue: number;
  cash: number;
}

export interface TradeRecord {
  symbol: string;
  buyDate: string;
  buyPrice: number;
  buyScore: number;
  buySignals: string; // 触发买入的信号描述
  sellDate?: string;
  sellPrice?: number;
  sellScore?: number;
  quantity: number;
  investAmount: number;
  buyCommission?: number;  // 买入佣金
  buyPlatformFee?: number; // 买入平台费
  sellCommission?: number; // 卖出佣金
  sellPlatformFee?: number;// 卖出平台费
  totalFees?: number;      // 总费用
  pnl?: number;
  pnlPercent?: number;
  holdingDays?: number;
  status: 'open' | 'closed';
  sellReason?: string; // 卖出原因：评分卖出/止损/止盈
}

export interface BacktestResult {
  totalReturn: number;
  totalReturnAmount: number; // 总收益金额（美元）
  totalFees: number;         // 总费用（美元）
  maxDrawdown: number;
  winRate: number;
  sharpeRatio: number;
  totalTrades: number;
  benchmarkReturn: number;
  equityCurve: EquityPoint[];
  trades: TradeRecord[];
  stocksScanned: number;
}

// ============ 费率计算 ============
/**
 * 计算单笔交易费率
 * 佣金：$0.0039/股，上限为交易额的0.5%
 * 平台费（固定式）：$0.004/股，最低$1，上限为交易额的0.5%
 */
export function calculateTradingFees(shares: number, tradeAmount: number): {
  commission: number;
  platformFee: number;
  total: number;
} {
  // 佣金：$0.0039/股，上限0.5%
  const commissionRaw = shares * 0.0039;
  const commissionCap = tradeAmount * 0.005;
  const commission = Math.min(commissionRaw, commissionCap);

  // 平台费（固定式）：$0.004/股，最低$1，上限0.5%
  const platformFeeRaw = Math.max(shares * 0.004, 1.0);
  const platformFeeCap = tradeAmount * 0.005;
  const platformFee = Math.min(platformFeeRaw, platformFeeCap);

  return {
    commission: Math.round(commission * 100) / 100,
    platformFee: Math.round(platformFee * 100) / 100,
    total: Math.round((commission + platformFee) * 100) / 100,
  };
}

export const STRATEGY_PRESETS = {
  classic: { buy: 60, sell: 40 },
  aggressive: { buy: 50, sell: 30 },
  conservative: { buy: 70, sell: 50 },
  custom: { buy: 60, sell: 40 },
};

export function getAffordableInvestAmount(
  targetInvestAmount: number,
  cash: number,
  price: number,
): number {
  const safeTarget = Math.max(0, Math.min(targetInvestAmount, cash));
  if (safeTarget <= 0 || price <= 0) return 0;

  // 预留手续费缓冲，避免 100% 仓位因手续费导致无法成交
  let investAmount = Math.min(safeTarget, cash * 0.995);

  // 如果加上费用仍超过现金，则逐步收缩仓位
  for (let i = 0; i < 4; i++) {
    const quantity = investAmount / price;
    const fees = calculateTradingFees(quantity, investAmount).total;
    if (investAmount + fees <= cash) return investAmount;
    investAmount = Math.max(0, cash - fees - 0.01);
  }

  return 0;
}

// ============ 指标计算（日线模式）============

/**
 * 将日线数据重采样为更短周期（模拟4h/2h）
 * 每N根日线合并为一根
 */
function resampleCandles(candles: Candle[], n: number): Candle[] {
  if (n <= 1 || candles.length === 0) return candles;
  const result: Candle[] = [];
  for (let i = 0; i < candles.length; i += n) {
    const chunk = candles.slice(i, i + n);
    if (chunk.length === 0) continue;
    result.push({
      time: chunk[0].time,
      open: chunk[0].open,
      high: Math.max(...chunk.map(c => c.high)),
      low: Math.min(...chunk.map(c => c.low)),
      close: chunk[chunk.length - 1].close,
      volume: chunk.reduce((s, c) => s + c.volume, 0),
    });
  }
  return result;
}

/**
 * 计算某只股票在某日的综合评分（纯日线模式）
 */
function calculateScoreFromDaily(
  symbol: string,
  dailyCandles: Candle[],
  subHourCandles1h: Candle[], // 可能为空
  subHourCandles30m: Candle[] // 可能为空
): ScoreResult | null {
  if (dailyCandles.length < 26) return null;

  const price = dailyCandles[dailyCandles.length - 1].close;

  // 模拟多时间框架（用日线重采样）
  const pseudo4h = dailyCandles.length >= 52 ? resampleCandles(dailyCandles, 2) : [];
  const pseudo2h = dailyCandles.length >= 78 ? resampleCandles(dailyCandles, 3) : [];

  // 梯子评分（优先用分钟数据，否则用日线）
  const ladderScore = scoreLadder(subHourCandles30m, subHourCandles1h, dailyCandles);

  // CD抄底评分（多时间框架）
  const cdScore = scoreCDSignal(dailyCandles, subHourCandles1h, pseudo4h, pseudo2h);

  // 缠论评分
  const chanLunScore = scoreChanLun(dailyCandles, subHourCandles1h);

  // 动能评分
  const momentumScore = scoreMomentum(subHourCandles30m, subHourCandles1h, dailyCandles);

  return calculateTotalScore(symbol, ladderScore, cdScore, chanLunScore, momentumScore, price);
}

/**
 * 主回测函数
 */
export async function runBacktest(config: BacktestConfig): Promise<BacktestResult> {
  const db = await getDb();
  if (!db) throw new Error('数据库不可用');

  await db.update(backtestJobs)
    .set({ status: 'running', progress: 0 })
    .where(eq(backtestJobs.id, config.jobId));

  try {
    // 1. 筛选股票池（过滤掉含特殊字符的代码）
    const allStocks = filterByMarketCap(UNIQUE_STOCK_POOL, config.marketCapFilter);
    const stocks = allStocks
      .filter(s => !s.symbol.includes('.') && !s.symbol.includes('-') && s.symbol.length <= 5);
    const symbols = stocks.map(s => s.symbol);

    console.log(`[Backtest] 开始回测，股票池: ${symbols.length}只，时间范围: ${config.startDate} ~ ${config.endDate}`);
    await updateProgress(db, config.jobId, 5, symbols.length);

    // 2. 获取交易日列表
    const tradingDays = await fetchTradingDays(config.startDate, config.endDate);
    if (tradingDays.length === 0) throw new Error('无法获取交易日数据，请检查日期范围');
    console.log(`[Backtest] 交易日: ${tradingDays.length}天`);

    // 3. 获取SPY基准数据
    const spyPrices = await fetchDailyPrices('SPY', config.startDate, config.endDate);
    const spyMap = new Map(spyPrices.map(p => [p.date, p.close]));
    const spyStart = spyPrices[0]?.close ?? 1;

    await updateProgress(db, config.jobId, 10, symbols.length);

    // 4. 预加载日线数据（扩展90天以便计算指标）
    const extendedStart = getExtendedStartDate(config.startDate, 120);
    const dailyCandleCache = new Map<string, Candle[]>();

    const batchSize = 15;
    let loadedCount = 0;
    for (let i = 0; i < symbols.length; i += batchSize) {
      const batch = symbols.slice(i, i + batchSize);
      await Promise.allSettled(batch.map(async (symbol) => {
        try {
          const candles = await fetchHistoricalCandles(symbol, '1d', extendedStart, config.endDate);
          if (candles.length >= 26) {
            dailyCandleCache.set(symbol, candles);
          }
        } catch {
          // 忽略单只股票失败
        }
      }));
      loadedCount += batch.length;
      const progress = 10 + Math.floor((loadedCount / symbols.length) * 35);
      await updateProgress(db, config.jobId, progress, symbols.length);
      await sleep(200);
    }

    const validSymbols = Array.from(dailyCandleCache.keys());
    console.log(`[Backtest] 成功加载 ${validSymbols.length}/${symbols.length} 只股票的日线数据`);

    if (validSymbols.length === 0) {
      throw new Error('无法获取任何股票数据，请检查网络连接或稍后重试');
    }

    // 5. 尝试获取1h数据（可选，失败不影响回测）
    const hourCandleCache = new Map<string, Candle[]>();
    // 只对前20只股票尝试获取1h数据
    const hourSymbols = validSymbols.slice(0, 20);
    await Promise.allSettled(hourSymbols.map(async (symbol) => {
      try {
        const candles = await fetchHistoricalCandles(symbol, '1h', extendedStart, config.endDate);
        if (candles.length >= 26) hourCandleCache.set(symbol, candles);
      } catch { /* ignore */ }
    }));

    await updateProgress(db, config.jobId, 50, validSymbols.length);

    // 6. 回测主循环
    let cash = config.initialCapital;
    const positions = new Map<string, {
      quantity: number;
      avgCost: number;
      buyDate: string;
      buyPrice: number;
      buyScore: number;
      buySignals: string;
      buyCommission?: number;
      buyPlatformFee?: number;
    }>();
    const trades: TradeRecord[] = [];
    const equityCurve: EquityPoint[] = [];

    // 预计算每只股票每天的评分（避免重复计算）
    // 使用滑动窗口：对每个交易日，用该日之前的数据计算指标
    const scoreCache = new Map<string, Map<string, ScoreResult>>(); // symbol -> date -> score

    for (const sym of validSymbols) {
      const dailyAll = dailyCandleCache.get(sym)!;
      const hourAll = hourCandleCache.get(sym) ?? [];
      const symScores = new Map<string, ScoreResult>();

      for (const date of tradingDays) {
        const dateTs = new Date(date + 'T23:59:59Z').getTime() / 1000;
        const dailySlice = dailyAll.filter(c => c.time <= dateTs);
        const hourSlice = hourAll.filter(c => c.time <= dateTs);

        if (dailySlice.length < 26) continue;

        const result = calculateScoreFromDaily(sym, dailySlice, hourSlice, []);
        if (result) symScores.set(date, result);
      }

      if (symScores.size > 0) scoreCache.set(sym, symScores);
    }

    console.log(`[Backtest] 评分计算完成，开始逐日回测...`);
    await updateProgress(db, config.jobId, 60, validSymbols.length);

    for (let dayIdx = 0; dayIdx < tradingDays.length; dayIdx++) {
      const date = tradingDays[dayIdx];
      const dateTs = new Date(date + 'T23:59:59Z').getTime() / 1000;

      // 计算当前持仓市值
      let positionValue = 0;
      for (const [sym, pos] of Array.from(positions.entries())) {
        const dailyCandles = dailyCandleCache.get(sym);
        if (dailyCandles) {
          const slice = dailyCandles.filter(c => c.time <= dateTs);
          if (slice.length > 0) {
            positionValue += pos.quantity * slice[slice.length - 1].close;
          } else {
            positionValue += pos.quantity * pos.buyPrice;
          }
        }
      }

      const portfolioValue = cash + positionValue;
      const spyClose = spyMap.get(date) ?? spyStart;
      const benchmarkValue = config.initialCapital * (spyClose / spyStart);
      equityCurve.push({ date, portfolioValue, benchmarkValue, cash });

      // 扫描卖出信号（止损/止盈优先，独立于评分缓存，确保每日严格执行）
      for (const [sym, pos] of Array.from(positions.entries())) {
        const dailyCandles = dailyCandleCache.get(sym);
        if (!dailyCandles) continue;
        const todaySlice = dailyCandles.filter(c => c.time <= dateTs);
        if (todaySlice.length === 0) continue;

        // 用今日收盘价计算盈亏（止损止盈不依赖评分缓存）
        const currentPrice = todaySlice[todaySlice.length - 1].close;
        const costBasis = pos.avgCost;
        const pnlPct = ((currentPrice - costBasis) / costBasis) * 100;

        // 止损/止盈：严格按价格触发，不依赖评分
        const hitStopLoss = config.stopLoss != null && pnlPct <= -Math.abs(config.stopLoss);
        const hitTakeProfit = config.takeProfit != null && pnlPct >= Math.abs(config.takeProfit);

        // 评分卖出：需要有评分数据
        const symScores = scoreCache.get(sym);
        const scoreResult = symScores?.get(date);
        const hitScoreSell = scoreResult != null && scoreResult.totalScore < config.sellThreshold;

        if (hitStopLoss || hitTakeProfit || hitScoreSell) {
          const sellPrice = currentPrice;
          const sellAmount = pos.quantity * sellPrice;
          const sellFees = calculateTradingFees(pos.quantity, sellAmount);
          cash += sellAmount - sellFees.total;

          const costBasisTotal = pos.quantity * pos.avgCost;
          const pnl = (sellAmount - sellFees.total) - (costBasisTotal + (pos.buyCommission ?? 0) + (pos.buyPlatformFee ?? 0));
          const totalInvested = costBasisTotal + (pos.buyCommission ?? 0) + (pos.buyPlatformFee ?? 0);
          const pnlPercent = (pnl / totalInvested) * 100;
          const holdingDays = Math.floor(
            (new Date(date).getTime() - new Date(pos.buyDate).getTime()) / (1000 * 60 * 60 * 24)
          );
          const totalFees = (pos.buyCommission ?? 0) + (pos.buyPlatformFee ?? 0) + sellFees.commission + sellFees.platformFee;

          let sellReason: string;
          if (hitStopLoss) {
            sellReason = `🔴 止损触发：当前价 $${sellPrice.toFixed(2)}，买入价 $${pos.buyPrice.toFixed(2)}，亏损 ${pnlPct.toFixed(2)}%（止损线 -${config.stopLoss}%）`;
          } else if (hitTakeProfit) {
            sellReason = `🟢 止盈触发：当前价 $${sellPrice.toFixed(2)}，买入价 $${pos.buyPrice.toFixed(2)}，盈利 ${pnlPct.toFixed(2)}%（止盈线 +${config.takeProfit}%）`;
          } else {
            const score = scoreResult!.totalScore;
            const scoreReasons = scoreResult!.reasons.length > 0 ? scoreResult!.reasons.join('、') : '综合评分下降';
            sellReason = `📉 评分卖出：综合评分 ${score.toFixed(1)} 分（低于卖出阈值 ${config.sellThreshold} 分）。当前信号：${scoreReasons}`;
          }

          trades.push({
            symbol: sym,
            buyDate: pos.buyDate,
            buyPrice: pos.buyPrice,
            buyScore: pos.buyScore,
            buySignals: pos.buySignals,
            sellDate: date,
            sellPrice,
            sellScore: scoreResult?.totalScore,
            quantity: pos.quantity,
            investAmount: pos.quantity * pos.avgCost,
            buyCommission: pos.buyCommission,
            buyPlatformFee: pos.buyPlatformFee,
            sellCommission: sellFees.commission,
            sellPlatformFee: sellFees.platformFee,
            totalFees,
            pnl,
            pnlPercent,
            holdingDays,
            status: 'closed',
            sellReason,
          });

          positions.delete(sym);
        }
      }

      // 扫描买入信号
      const maxPositions = Math.max(1, Math.floor(100 / config.positionSize));
      if (positions.size < maxPositions) {
        const candidates: ScoreResult[] = [];

        for (const sym of validSymbols) {
          if (positions.has(sym)) continue;
          const symScores = scoreCache.get(sym);
          const scoreResult = symScores?.get(date);
          if (scoreResult && scoreResult.totalScore >= config.buyThreshold) {
            candidates.push(scoreResult);
          }
        }

        // 按分数排序，选最高分的买入
        candidates.sort((a, b) => b.totalScore - a.totalScore);
        const slotsAvailable = maxPositions - positions.size;
        const toBuy = candidates.slice(0, slotsAvailable);

        for (const scoreResult of toBuy) {
          const targetInvestAmount = portfolioValue * (config.positionSize / 100);
          const investAmount = getAffordableInvestAmount(targetInvestAmount, cash, scoreResult.price);
          if (investAmount < 100) continue;

          const quantity = investAmount / scoreResult.price;
          // 计算买入费率
          const buyFees = calculateTradingFees(quantity, investAmount);
          if (investAmount + buyFees.total > cash) continue;
          cash -= (investAmount + buyFees.total);

          // 构建详细买入原因
          const scoreBreakdown = `综合评分 ${scoreResult.totalScore.toFixed(1)} 分（梗子 ${scoreResult.ladderScore.toFixed(0)}分 + CD ${scoreResult.cdScore.toFixed(0)}分 + 缠论 ${scoreResult.chanLunScore.toFixed(0)}分 + 动能 ${scoreResult.momentumScore.toFixed(0)}分）`;
          const signalDetails = scoreResult.reasons.length > 0
            ? `信号：${scoreResult.reasons.join('、')}`
            : '各项指标共同确认';
          const signals = `${scoreBreakdown}\n${signalDetails}`;

          positions.set(scoreResult.symbol, {
            quantity,
            avgCost: scoreResult.price,
            buyDate: date,
            buyPrice: scoreResult.price,
            buyScore: scoreResult.totalScore,
            buySignals: signals,
            buyCommission: buyFees.commission,
            buyPlatformFee: buyFees.platformFee,
          });
        }
      }

      if (dayIdx % 10 === 0) {
        const progress = 60 + Math.floor((dayIdx / tradingDays.length) * 35);
        await updateProgress(db, config.jobId, progress, validSymbols.length);
      }
    }

    // 7. 强制平仓（回测结束）
    const lastDay = tradingDays[tradingDays.length - 1];
    const lastDayTs = new Date(lastDay + 'T23:59:59Z').getTime() / 1000;

    for (const [sym, pos] of Array.from(positions.entries())) {
      const dailyCandles = dailyCandleCache.get(sym);
      if (!dailyCandles) continue;
      const slice = dailyCandles.filter(c => c.time <= lastDayTs);
      if (slice.length === 0) continue;

      const sellPrice = slice[slice.length - 1].close;
      const sellAmount = pos.quantity * sellPrice;
      const sellFees = calculateTradingFees(pos.quantity, sellAmount);
      const costBasisTotal = pos.quantity * pos.avgCost;
      const pnl = (sellAmount - sellFees.total) - (costBasisTotal + (pos.buyCommission ?? 0) + (pos.buyPlatformFee ?? 0));
      const totalInvested = costBasisTotal + (pos.buyCommission ?? 0) + (pos.buyPlatformFee ?? 0);
      const pnlPercent = (pnl / totalInvested) * 100;
      const holdingDays = Math.floor(
        (new Date(lastDay).getTime() - new Date(pos.buyDate).getTime()) / (1000 * 60 * 60 * 24)
      );
      const totalFees = (pos.buyCommission ?? 0) + (pos.buyPlatformFee ?? 0) + sellFees.commission + sellFees.platformFee;

      trades.push({
        symbol: sym,
        buyDate: pos.buyDate,
        buyPrice: pos.buyPrice,
        buyScore: pos.buyScore,
        buySignals: pos.buySignals,
        sellDate: lastDay,
        sellPrice,
        quantity: pos.quantity,
        investAmount: pos.quantity * pos.avgCost,
        buyCommission: pos.buyCommission,
        buyPlatformFee: pos.buyPlatformFee,
        sellCommission: sellFees.commission,
        sellPlatformFee: sellFees.platformFee,
        totalFees,
        pnl,
        pnlPercent,
        holdingDays,
        status: 'closed',
      });
    }

    // 8. 统计指标
    const finalValue = equityCurve[equityCurve.length - 1]?.portfolioValue ?? config.initialCapital;
    const totalReturn = ((finalValue - config.initialCapital) / config.initialCapital) * 100;
    const totalReturnAmount = finalValue - config.initialCapital;
    const totalFees = trades.reduce((sum, t) => sum + (t.totalFees ?? 0), 0);
    const spyFinal = spyPrices[spyPrices.length - 1]?.close ?? spyStart;
    const benchmarkReturn = ((spyFinal - spyStart) / spyStart) * 100;
    const maxDrawdown = calculateMaxDrawdown(equityCurve.map(e => e.portfolioValue));
    const closedTrades = trades.filter(t => t.status === 'closed' && t.pnl !== undefined);
    const winTrades = closedTrades.filter(t => (t.pnl ?? 0) > 0);
    const winRate = closedTrades.length > 0 ? (winTrades.length / closedTrades.length) * 100 : 0;
    const sharpeRatio = calculateSharpeRatio(equityCurve.map(e => e.portfolioValue));

    console.log(`[Backtest] 完成！交易次数: ${trades.length}，总收益: ${totalReturn.toFixed(2)}%，胜率: ${winRate.toFixed(1)}%`);

    // 9. 保存交易记录
    if (trades.length > 0) {
      const tradeInserts = trades.map(t => ({
        jobId: config.jobId,
        symbol: t.symbol,
        buyDate: t.buyDate,
        buyPrice: String(t.buyPrice.toFixed(4)),
        buyScore: t.buyScore ? String(t.buyScore.toFixed(2)) : null,
        buySignals: t.buySignals ?? null,
        sellDate: t.sellDate ?? null,
        sellPrice: t.sellPrice ? String(t.sellPrice.toFixed(4)) : null,
        sellScore: t.sellScore ? String(t.sellScore.toFixed(2)) : null,
        quantity: String(t.quantity.toFixed(4)),
        investAmount: String(t.investAmount.toFixed(2)),
        pnl: t.pnl !== undefined ? String(t.pnl.toFixed(2)) : null,
        pnlPercent: t.pnlPercent !== undefined ? String(t.pnlPercent.toFixed(4)) : null,
        holdingDays: t.holdingDays ?? null,
        status: t.status,
      sellReason: (t as any).sellReason ?? null,
      }));

      const insertBatch = 50;
      for (let i = 0; i < tradeInserts.length; i += insertBatch) {
        await db.insert(backtestTrades).values(tradeInserts.slice(i, i + insertBatch) as any);
      }
    }

    // 10. 更新任务结果
    await db.update(backtestJobs).set({
      status: 'completed',
      progress: 100,
      totalReturn: String(totalReturn.toFixed(4)),
      totalReturnAmount: String(totalReturnAmount.toFixed(2)),
      totalFees: String(totalFees.toFixed(2)),
      finalCapital: String(finalValue.toFixed(2)),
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
      totalReturnAmount,
      totalFees,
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
    console.error(`[Backtest] 失败: ${error.message}`);
    await db.update(backtestJobs).set({
      status: 'failed',
      errorMessage: error.message,
    }).where(eq(backtestJobs.id, config.jobId));
    throw error;
  }
}

async function updateProgress(db: any, jobId: number, progress: number, stocksScanned: number) {
  await db.update(backtestJobs)
    .set({ progress, stocksScanned })
    .where(eq(backtestJobs.id, jobId));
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
    if (values[i - 1] > 0) {
      returns.push((values[i] - values[i - 1]) / values[i - 1]);
    }
  }
  if (returns.length === 0) return 0;
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / returns.length;
  const std = Math.sqrt(variance);
  if (std === 0) return 0;
  const annualizedReturn = mean * 252;
  const annualizedStd = std * Math.sqrt(252);
  const riskFreeRate = 0.05;
  return (annualizedReturn - riskFreeRate) / annualizedStd;
}
