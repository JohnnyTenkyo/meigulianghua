/**
 * Yahoo Finance 数据获取模块
 * 完全免费，无需API密钥
 */

import axios from 'axios';
import type { Candle } from './indicators';

const YF_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';
const YF_QUOTE = 'https://query1.finance.yahoo.com/v8/finance/chart';

const axiosInstance = axios.create({
  timeout: 15000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'application/json',
  },
});

/**
 * 获取历史K线数据
 */
export async function fetchHistoricalCandles(
  symbol: string,
  interval: '30m' | '1h' | '1d',
  startDate: string, // YYYY-MM-DD
  endDate: string    // YYYY-MM-DD
): Promise<Candle[]> {
  try {
    const start = Math.floor(new Date(startDate).getTime() / 1000);
    const end = Math.floor(new Date(endDate + 'T23:59:59').getTime() / 1000);

    const response = await axiosInstance.get(`${YF_BASE}/${encodeURIComponent(symbol)}`, {
      params: {
        interval,
        period1: start,
        period2: end,
        includePrePost: false,
        events: 'div,splits',
      },
    });

    const result = response.data?.chart?.result?.[0];
    if (!result) return [];

    const timestamps: number[] = result.timestamp || [];
    const quotes = result.indicators?.quote?.[0];
    if (!quotes) return [];

    const candles: Candle[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const close = quotes.close?.[i];
      if (close === null || close === undefined || isNaN(close)) continue;
      candles.push({
        time: timestamps[i],
        open: quotes.open?.[i] ?? close,
        high: quotes.high?.[i] ?? close,
        low: quotes.low?.[i] ?? close,
        close,
        volume: quotes.volume?.[i] ?? 0,
      });
    }
    return candles;
  } catch (error: any) {
    console.warn(`[YF] Failed to fetch ${symbol} ${interval}: ${error.message}`);
    return [];
  }
}

/**
 * 获取近期K线（用于实时指标计算）
 */
export async function fetchRecentCandles(
  symbol: string,
  interval: '30m' | '1h' | '1d',
  range: '5d' | '1mo' | '3mo' | '6mo' | '1y' | '2y'
): Promise<Candle[]> {
  try {
    const response = await axiosInstance.get(`${YF_BASE}/${encodeURIComponent(symbol)}`, {
      params: { interval, range, includePrePost: false },
    });

    const result = response.data?.chart?.result?.[0];
    if (!result) return [];

    const timestamps: number[] = result.timestamp || [];
    const quotes = result.indicators?.quote?.[0];
    if (!quotes) return [];

    const candles: Candle[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const close = quotes.close?.[i];
      if (close === null || close === undefined || isNaN(close)) continue;
      candles.push({
        time: timestamps[i],
        open: quotes.open?.[i] ?? close,
        high: quotes.high?.[i] ?? close,
        low: quotes.low?.[i] ?? close,
        close,
        volume: quotes.volume?.[i] ?? 0,
      });
    }
    return candles;
  } catch (error: any) {
    console.warn(`[YF] Failed to fetch recent ${symbol} ${interval}: ${error.message}`);
    return [];
  }
}

/**
 * 获取股票当前市值（亿美元）
 */
export async function fetchMarketCap(symbol: string): Promise<number | null> {
  try {
    const response = await axiosInstance.get(
      `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}`,
      { params: { modules: 'summaryDetail,defaultKeyStatistics' } }
    );
    const summary = response.data?.quoteSummary?.result?.[0];
    const marketCap = summary?.summaryDetail?.marketCap?.raw
      ?? summary?.defaultKeyStatistics?.marketCap?.raw;
    if (!marketCap) return null;
    return marketCap / 1e8; // 转换为亿美元
  } catch {
    return null;
  }
}

/**
 * 批量获取股票市值
 */
export async function fetchMarketCaps(symbols: string[]): Promise<Record<string, number>> {
  const result: Record<string, number> = {};
  const batchSize = 5;
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);
    const promises = batch.map(async (sym) => {
      const cap = await fetchMarketCap(sym);
      if (cap !== null) result[sym] = cap;
    });
    await Promise.allSettled(promises);
    // 避免频率限制
    if (i + batchSize < symbols.length) {
      await new Promise(r => setTimeout(r, 200));
    }
  }
  return result;
}

/**
 * 获取日线收盘价序列（用于回测）
 */
export async function fetchDailyPrices(
  symbol: string,
  startDate: string,
  endDate: string
): Promise<Array<{ date: string; open: number; high: number; low: number; close: number; volume: number }>> {
  const candles = await fetchHistoricalCandles(symbol, '1d', startDate, endDate);
  return candles.map(c => ({
    date: new Date(c.time * 1000).toISOString().split('T')[0],
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
    volume: c.volume,
  }));
}

/**
 * 获取交易日列表
 */
export async function fetchTradingDays(startDate: string, endDate: string): Promise<string[]> {
  const spyCandles = await fetchHistoricalCandles('SPY', '1d', startDate, endDate);
  return spyCandles.map(c => new Date(c.time * 1000).toISOString().split('T')[0]);
}

/**
 * 延迟函数
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
