/**
 * 今日信号扫描器
 * 对股票池实时计算当日综合评分，筛选买入/卖出信号
 */

import { UNIQUE_STOCK_POOL, filterByMarketCap, type MarketCapFilter } from '../shared/stockPool';
import {
  scoreLadder, scoreCDSignal, scoreChanLun, scoreMomentum, checkAdaptiveTrendSignal, calculateTotalScore,
  type Candle, type ScoreResult
} from './indicators';
import { fetchHistoricalCandles, sleep } from './yahooFinance';

export interface SignalScanConfig {
  marketCapFilter: MarketCapFilter;
  buyThreshold: number;
  sellThreshold: number;
}

export interface SignalResult {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  totalScore: number;
  ladderScore: number;
  cdScore: number;
  chanLunScore: number;
  momentumScore: number;
  adaptiveTrendScore: number;
  signal: 'buy' | 'sell' | 'watch' | 'neutral';
  reasons: string[];
  scannedAt: string;
}

export interface ScanResult {
  buySignals: SignalResult[];
  sellSignals: SignalResult[];
  watchSignals: SignalResult[];
  totalScanned: number;
  scanTime: number; // ms
}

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

export async function scanSignals(config: SignalScanConfig): Promise<ScanResult> {
  const startTime = Date.now();
  // 筛选股票池（全部扫描，无数量限制）
  const stocks = filterByMarketCap(UNIQUE_STOCK_POOL, config.marketCapFilter)
    .filter(s => !s.symbol.includes('.') && s.symbol.length <= 5);

  // 计算日期范围（最近 180 天用于指标计算）
  const endDate = new Date().toISOString().split('T')[0];
  const startDate = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const results: SignalResult[] = [];
  const batchSize = 10;

  for (let i = 0; i < stocks.length; i += batchSize) {
    const batch = stocks.slice(i, i + batchSize);

    await Promise.allSettled(batch.map(async (stock) => {
      try {
        const dailyCandles = await fetchHistoricalCandles(stock.symbol, '1d', startDate, endDate);
        if (dailyCandles.length < 26) return;

        const price = dailyCandles[dailyCandles.length - 1].close;
        const pseudo4h = dailyCandles.length >= 52 ? resampleCandles(dailyCandles, 2) : [];
        const pseudo2h = dailyCandles.length >= 78 ? resampleCandles(dailyCandles, 3) : [];

        const ladderScore = scoreLadder([], [], dailyCandles);
        const cdScore = scoreCDSignal(dailyCandles, [], pseudo4h, pseudo2h);
        const chanLunScore = scoreChanLun(dailyCandles, []);
        const momentumScore = scoreMomentum([], [], dailyCandles);
        const adaptiveTrendScore = checkAdaptiveTrendSignal(dailyCandles);

        const scoreResult = calculateTotalScore(
          stock.symbol, ladderScore, cdScore, chanLunScore, momentumScore, adaptiveTrendScore, price
        );

        let signal: SignalResult['signal'] = 'neutral';
        if (scoreResult.totalScore >= config.buyThreshold) {
          signal = 'buy';
        } else if (scoreResult.totalScore <= config.sellThreshold) {
          signal = 'sell';
        } else if (scoreResult.totalScore >= config.buyThreshold - 10) {
          signal = 'watch'; // 接近买入阈值，观察
        }

        results.push({
          symbol: stock.symbol,
          name: stock.name,
          sector: stock.sectors[0] ?? '其他',
          price,
          totalScore: scoreResult.totalScore,
          ladderScore: scoreResult.ladderScore,
          cdScore: scoreResult.cdScore,
          chanLunScore: scoreResult.chanLunScore,
          momentumScore: scoreResult.momentumScore,
          adaptiveTrendScore: scoreResult.adaptiveTrendScore,
          signal,
          reasons: scoreResult.reasons,
          scannedAt: new Date().toISOString(),
        });
      } catch {
        // 忽略单只股票失败
      }
    }));

    await sleep(100);
  }

  // 按评分排序
  results.sort((a, b) => b.totalScore - a.totalScore);

  const buySignals = results.filter(r => r.signal === 'buy');
  const sellSignals = results.filter(r => r.signal === 'sell');
  const watchSignals = results.filter(r => r.signal === 'watch');

  return {
    buySignals,
    sellSignals,
    watchSignals,
    totalScanned: results.length,
    scanTime: Date.now() - startTime,
  };
}
