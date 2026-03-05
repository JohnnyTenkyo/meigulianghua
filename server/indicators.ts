/**
 * 四大核心技术指标计算引擎
 * 1. 梯子穿越 (Ladder Cross)
 * 2. 禅动指标 CD (Chan Dong)
 * 3. 缠论分型 (Chan Lun Pattern)
 * 4. 买卖动能 (Momentum)
 */

export interface Candle {
  time: number; // Unix timestamp (seconds)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// ============ 辅助函数 ============

export function ema(data: number[], period: number): number[] {
  const result: number[] = new Array(data.length).fill(0);
  if (data.length === 0) return result;
  result[0] = data[0];
  const k = 2 / (period + 1);
  for (let i = 1; i < data.length; i++) {
    result[i] = data[i] * k + result[i - 1] * (1 - k);
  }
  return result;
}

export function calculateMACD(candles: Candle[], fast = 12, slow = 26, signal = 9) {
  const closes = candles.map(c => c.close);
  const emaFast = ema(closes, fast);
  const emaSlow = ema(closes, slow);
  const diff = emaFast.map((v, i) => v - emaSlow[i]);
  const dea = ema(diff, signal);
  const macd = diff.map((v, i) => 2 * (v - dea[i]));
  return { diff, dea, macd };
}

// ============ 指标1: 梯子穿越 ============

interface LadderData {
  blueUp: number;
  blueDn: number;
  yellowUp: number;
  yellowDn: number;
}

function calculateLadder(candles: Candle[]): LadderData[] {
  if (candles.length === 0) return [];
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  const A = ema(highs, 24);
  const B = ema(lows, 23);
  const A1 = ema(highs, 89);
  const B1 = ema(lows, 90);
  return candles.map((_, i) => ({
    blueUp: A[i],
    blueDn: B[i],
    yellowUp: A1[i],
    yellowDn: B1[i],
  }));
}

export function checkLadderCross(candles: Candle[], ladder: LadderData[]): number {
  if (candles.length < 3 || ladder.length < 3) return 0;
  const last = ladder[ladder.length - 1];
  const prev = ladder[ladder.length - 2];
  const lastCandle = candles[candles.length - 1];

  const candleAboveBlueDn = lastCandle.close > last.blueDn;
  if (!candleAboveBlueDn) return 0;

  const blueUpCrossYellowUp = last.blueUp > last.yellowUp && prev.blueUp <= prev.yellowUp;
  const blueDnBelowYellowUp = last.blueDn < last.yellowUp;

  if (blueUpCrossYellowUp && blueDnBelowYellowUp) return 100;
  if (last.blueUp > last.yellowUp && blueDnBelowYellowUp) return 70;
  if (last.blueDn > last.yellowUp) return 40;
  return 0;
}

export function scoreLadder(candles30m: Candle[], candles1h: Candle[]): number {
  let score = 0;
  if (candles30m.length > 0) {
    const ladder30m = calculateLadder(candles30m);
    score += checkLadderCross(candles30m, ladder30m) * 0.7;
  }
  if (candles1h.length > 0) {
    const ladder1h = calculateLadder(candles1h);
    score += checkLadderCross(candles1h, ladder1h) * 0.3;
  }
  return Math.min(score, 100);
}

// ============ 指标2: 禅动指标 CD ============

export function checkCDSignal(candles: Candle[]): number {
  if (candles.length < 30) return 0;
  const { diff, dea, macd } = calculateMACD(candles);
  const last = candles.length - 1;
  const prev = last - 1;
  let score = 0;

  // MACD金叉
  if (diff[last] > dea[last] && diff[prev] <= dea[prev]) score += 50;
  // MACD柱转正
  if (macd[last] > 0 && macd[prev] <= 0) score += 30;
  // DIFF在0轴附近
  if (Math.abs(diff[last]) < 0.5) score += 20;

  return Math.min(score, 100);
}

export function scoreCDSignal(candlesDaily: Candle[], candles1h: Candle[]): number {
  let score = 0;
  if (candlesDaily.length > 0) score += checkCDSignal(candlesDaily) * 0.7;
  if (candles1h.length > 0) score += checkCDSignal(candles1h) * 0.3;
  return Math.min(score, 100);
}

// ============ 指标3: 缠论分型 ============

interface MergedCandle {
  time: number;
  high: number;
  low: number;
  open: number;
  close: number;
}

function mergeCandles(candles: Candle[]): MergedCandle[] {
  if (candles.length === 0) return [];
  const merged: MergedCandle[] = [{
    time: candles[0].time,
    high: candles[0].high,
    low: candles[0].low,
    open: candles[0].open,
    close: candles[0].close,
  }];

  for (let i = 1; i < candles.length; i++) {
    const curr = candles[i];
    const last = merged[merged.length - 1];
    const isContaining = curr.high >= last.high && curr.low <= last.low;
    const isContained = curr.high <= last.high && curr.low >= last.low;

    if (isContaining || isContained) {
      const isUpTrend = merged.length >= 2 ? last.high > merged[merged.length - 2].high : curr.close > curr.open;
      if (isUpTrend) {
        last.high = Math.max(last.high, curr.high);
        last.low = Math.max(last.low, curr.low);
      } else {
        last.high = Math.min(last.high, curr.high);
        last.low = Math.min(last.low, curr.low);
      }
    } else {
      merged.push({ time: curr.time, high: curr.high, low: curr.low, open: curr.open, close: curr.close });
    }
  }
  return merged;
}

function findBottomFenXing(merged: MergedCandle[]): boolean {
  if (merged.length < 3) return false;
  for (let i = merged.length - 3; i < merged.length - 1; i++) {
    if (i < 1) continue;
    const prev = merged[i - 1];
    const curr = merged[i];
    const next = merged[i + 1];
    if (curr.low < prev.low && curr.low < next.low && curr.high < prev.high && curr.high < next.high) {
      return true;
    }
  }
  return false;
}

function checkBottomDivergence(candles: Candle[], diffValues: number[]): boolean {
  if (candles.length < 10) return false;
  const lowPoints: Array<{ index: number; price: number; diff: number }> = [];
  for (let i = 1; i < candles.length - 1; i++) {
    if (candles[i].low < candles[i - 1].low && candles[i].low < candles[i + 1].low) {
      lowPoints.push({ index: i, price: candles[i].low, diff: diffValues[i] });
    }
  }
  if (lowPoints.length < 2) return false;
  const recent = lowPoints.slice(-2);
  const [prev, curr] = recent;
  return curr.price < prev.price && curr.diff > prev.diff && curr.diff < 0;
}

export function checkChanLunSignal(candles: Candle[]): number {
  if (candles.length < 10) return 0;
  const merged = mergeCandles(candles);
  const hasBottomFenXing = findBottomFenXing(merged);
  const { diff } = calculateMACD(candles);
  const hasDivergence = checkBottomDivergence(candles, diff);

  if (hasBottomFenXing && hasDivergence) return 100;
  if (hasBottomFenXing) return 60;
  if (hasDivergence) return 40;
  return 0;
}

export function scoreChanLun(candlesDaily: Candle[], candles1h: Candle[]): number {
  let score = 0;
  if (candlesDaily.length > 0) score += checkChanLunSignal(candlesDaily) * 0.7;
  if (candles1h.length > 0) score += checkChanLunSignal(candles1h) * 0.3;
  return Math.min(score, 100);
}

// ============ 指标4: 买卖动能 ============

export function checkMomentumSignal(candles: Candle[]): number {
  if (candles.length < 20) return 0;
  const buyMomentum: number[] = [];
  const sellMomentum: number[] = [];

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const volumeWeight = c.volume > 0 ? Math.log(c.volume + 1) / 10 : 1;
    const priceChangeRatio = c.open > 0 ? (c.close - c.open) / c.open : 0;

    let buy = priceChangeRatio > 0 ? Math.abs(priceChangeRatio) * volumeWeight * 1000 : 0;
    let sell = priceChangeRatio < 0 ? Math.abs(priceChangeRatio) * volumeWeight * 1000 : 0;

    if (i > 0) {
      buy = buyMomentum[i - 1] * 0.9 + buy * 0.1;
      sell = sellMomentum[i - 1] * 0.9 + sell * 0.1;
    }
    buyMomentum.push(buy);
    sellMomentum.push(sell);
  }

  const yellowLine = ema(buyMomentum, 5);
  const greenLine = ema(sellMomentum, 5);
  const last = candles.length - 1;
  const prev = last - 1;

  const yellowCrossGreen = yellowLine[last] > greenLine[last] && yellowLine[prev] <= greenLine[prev];
  const barTurnRed = (buyMomentum[last] - sellMomentum[last]) > 0 && (buyMomentum[prev] - sellMomentum[prev]) <= 0;

  if (yellowCrossGreen && barTurnRed) return 100;
  if (yellowCrossGreen || barTurnRed) return 60;
  return 0;
}

export function scoreMomentum(candles30m: Candle[], candles1h: Candle[]): number {
  const momentumCandles = candles30m.length > 0 ? candles30m : candles1h;
  return momentumCandles.length > 0 ? checkMomentumSignal(momentumCandles) : 0;
}

// ============ 综合评分 ============

export interface ScoreResult {
  symbol: string;
  totalScore: number;
  ladderScore: number;
  cdScore: number;
  chanLunScore: number;
  momentumScore: number;
  price: number;
  reasons: string[];
}

export function calculateTotalScore(
  symbol: string,
  ladderScore: number,
  cdScore: number,
  chanLunScore: number,
  momentumScore: number,
  price: number
): ScoreResult {
  // 加权: 梯子40% + CD30% + 缠论20% + 动能10%
  const totalScore = ladderScore * 0.4 + cdScore * 0.3 + chanLunScore * 0.2 + momentumScore * 0.1;
  const reasons: string[] = [];
  if (ladderScore > 70) reasons.push('梯子穿越信号强');
  if (cdScore > 70) reasons.push('禅动指标买入');
  if (chanLunScore > 70) reasons.push('底分型+底背离');
  if (momentumScore > 70) reasons.push('买卖动能转强');

  return { symbol, totalScore, ladderScore, cdScore, chanLunScore, momentumScore, price, reasons };
}

// ============ 卖出信号检测 ============

export function checkSellSignals(
  candles30m: Candle[],
  candles1h: Candle[],
  candlesDaily: Candle[]
): number {
  // 反向信号检测（高分 = 应该卖出）
  let sellScore = 0;

  // 梯子死叉
  if (candles30m.length >= 3) {
    const ladder = calculateLadder(candles30m);
    const last = ladder[ladder.length - 1];
    const prev = ladder[ladder.length - 2];
    // 蓝梯下穿黄梯
    if (last.blueUp < last.yellowUp && prev.blueUp >= prev.yellowUp) sellScore += 40;
    // 价格跌破蓝梯下轨
    const lastCandle = candles30m[candles30m.length - 1];
    if (lastCandle.close < last.blueDn) sellScore += 20;
  }

  // MACD死叉
  if (candlesDaily.length >= 30) {
    const { diff, dea } = calculateMACD(candlesDaily);
    const last = candlesDaily.length - 1;
    const prev = last - 1;
    if (diff[last] < dea[last] && diff[prev] >= dea[prev]) sellScore += 30;
    if (diff[last] < 0 && diff[prev] >= 0) sellScore += 20;
  }

  // 动能转弱
  if (candles30m.length >= 20) {
    const buyMomentum: number[] = [];
    const sellMomentum: number[] = [];
    for (let i = 0; i < candles30m.length; i++) {
      const c = candles30m[i];
      const volumeWeight = c.volume > 0 ? Math.log(c.volume + 1) / 10 : 1;
      const priceChangeRatio = c.open > 0 ? (c.close - c.open) / c.open : 0;
      let buy = priceChangeRatio > 0 ? Math.abs(priceChangeRatio) * volumeWeight * 1000 : 0;
      let sell = priceChangeRatio < 0 ? Math.abs(priceChangeRatio) * volumeWeight * 1000 : 0;
      if (i > 0) {
        buy = buyMomentum[i - 1] * 0.9 + buy * 0.1;
        sell = sellMomentum[i - 1] * 0.9 + sell * 0.1;
      }
      buyMomentum.push(buy);
      sellMomentum.push(sell);
    }
    const yellowLine = ema(buyMomentum, 5);
    const greenLine = ema(sellMomentum, 5);
    const last = candles30m.length - 1;
    const prev = last - 1;
    // 绿线穿越黄线（卖出信号）
    if (greenLine[last] > yellowLine[last] && greenLine[prev] <= yellowLine[prev]) sellScore += 10;
  }

  return Math.min(sellScore, 100);
}
