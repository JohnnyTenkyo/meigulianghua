/**
 * 四大核心技术指标计算引擎 v2
 * 1. 梯子穿越 (Ladder Cross) - 蓝梯突破黄梯，15min/30min/1h
 * 2. 禅动指标 CD 抄底 (Chan Dong) - 日线/4h/3h/2h/1h 多时间框架
 * 3. 缠论分型 (Chan Lun Pattern) - 底分型 + 底背离
 * 4. 买卖动能 (Momentum) - 黄线绿线穿越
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
  if (data.length === 0) return [];
  const result: number[] = new Array(data.length).fill(0);
  result[0] = data[0];
  const k = 2 / (period + 1);
  for (let i = 1; i < data.length; i++) {
    result[i] = data[i] * k + result[i - 1] * (1 - k);
  }
  return result;
}

export function sma(data: number[], period: number): number[] {
  if (data.length === 0) return [];
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(data.slice(0, i + 1).reduce((a, b) => a + b, 0) / (i + 1));
    } else {
      result.push(data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period);
    }
  }
  return result;
}

export function calculateMACD(candles: Candle[], fast = 12, slow = 26, signal = 9) {
  if (candles.length < slow) return { diff: [], dea: [], macd: [] };
  const closes = candles.map(c => c.close);
  const emaFast = ema(closes, fast);
  const emaSlow = ema(closes, slow);
  const diff = emaFast.map((v, i) => v - emaSlow[i]);
  const dea = ema(diff, signal);
  const macd = diff.map((v, i) => 2 * (v - dea[i]));
  return { diff, dea, macd };
}

export function calculateRSI(candles: Candle[], period = 14): number[] {
  if (candles.length === 0) return [];
  const closes = candles.map(c => c.close);
  const out = new Array(closes.length).fill(50);
  for (let i = period; i < closes.length; i++) {
    let gains = 0;
    let losses = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = closes[j] - closes[j - 1];
      if (diff >= 0) gains += diff;
      else losses -= diff;
    }
    const rs = losses === 0 ? 100 : gains / losses;
    out[i] = 100 - (100 / (1 + rs));
  }
  return out;
}

// ============ 指标1: 梯子穿越 ============
// 蓝色梯子 = EMA(High,24) / EMA(Low,23)
// 黄色梯子 = EMA(High,89) / EMA(Low,90)
// 买入信号：蓝梯下轨突破黄梯上轨（蓝色梯子整体高于黄色梯子）

interface LadderData {
  blueUp: number;   // 蓝梯上轨
  blueDn: number;   // 蓝梯下轨
  yellowUp: number; // 黄梯上轨
  yellowDn: number; // 黄梯下轨
}

function calculateLadder(candles: Candle[]): LadderData[] {
  if (candles.length < 5) return [];
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  const blueUp = ema(highs, 24);
  const blueDn = ema(lows, 23);
  const yellowUp = ema(highs, 89);
  const yellowDn = ema(lows, 90);
  return candles.map((_, i) => ({
    blueUp: blueUp[i],
    blueDn: blueDn[i],
    yellowUp: yellowUp[i],
    yellowDn: yellowDn[i],
  }));
}

/**
 * 检测梯子穿越信号
 * 返回 0-100 分
 * 100分：蓝梯刚刚突破黄梯（金叉）
 * 80分：蓝梯已在黄梯上方（持续看多）
 * 50分：蓝梯下轨在黄梯上轨附近（接近突破）
 */
export function checkLadderCross(candles: Candle[], ladder: LadderData[]): number {
  if (candles.length < 3 || ladder.length < 3) return 0;
  const n = ladder.length;
  const last = ladder[n - 1];
  const prev = ladder[n - 2];
  const prev2 = ladder[n - 3];
  const lastCandle = candles[n - 1];

  // 蓝梯下轨突破黄梯上轨（金叉，最强信号）
  const justCrossed = last.blueDn > last.yellowUp && prev.blueDn <= prev.yellowUp;
  if (justCrossed) return 100;

  // 近3根K线内有金叉
  const recentCross = last.blueDn > last.yellowUp && prev2.blueDn <= prev2.yellowUp;
  if (recentCross) return 90;

  // 蓝梯整体在黄梯上方（持续多头）
  if (last.blueDn > last.yellowUp && last.blueUp > last.yellowUp) return 80;

  // 蓝梯上轨在黄梯上方，下轨接近黄梯上轨（即将突破）
  if (last.blueUp > last.yellowUp && last.blueDn > last.yellowDn) {
    // 价格在蓝梯内部
    if (lastCandle.close > last.blueDn) return 60;
    return 40;
  }

  // 价格在蓝梯上方（多头趋势）
  if (lastCandle.close > last.blueUp) return 30;

  return 0;
}

/**
 * 综合多时间框架梯子评分
 * 优先使用 30m，辅以 1h
 * 如果只有日线数据，用日线梯子
 */
export function scoreLadder(
  candles30m: Candle[],
  candles1h: Candle[],
  candlesDaily?: Candle[]
): number {
  let score = 0;
  let weight = 0;

  if (candles30m.length >= 30) {
    const ladder = calculateLadder(candles30m);
    const s = checkLadderCross(candles30m, ladder);
    score += s * 0.6;
    weight += 0.6;
  }

  if (candles1h.length >= 30) {
    const ladder = calculateLadder(candles1h);
    const s = checkLadderCross(candles1h, ladder);
    score += s * 0.4;
    weight += 0.4;
  }

  // 如果分钟数据不足，用日线代替
  if (weight < 0.3 && candlesDaily && candlesDaily.length >= 30) {
    const ladder = calculateLadder(candlesDaily);
    const s = checkLadderCross(candlesDaily, ladder);
    score = s;
    weight = 1;
  }

  return weight > 0 ? Math.min(score / weight, 100) : 0;
}

// ============ 指标2: 禅动指标 CD 抄底 ============
// CD抄底 = MACD底背离 + MACD金叉 + 价格低位
// 支持多时间框架：日线/4h/3h/2h/1h

/**
 * 检测单一时间框架的CD抄底信号
 * 返回 0-100 分
 */
export function checkCDBottomSignal(candles: Candle[]): number {
  if (candles.length < 26) return 0;
  const { diff, dea, macd } = calculateMACD(candles);
  if (diff.length === 0) return 0;

  const last = candles.length - 1;
  const prev = last - 1;
  let score = 0;

  // MACD金叉（diff上穿dea）
  const goldCross = diff[last] > dea[last] && diff[prev] <= dea[prev];
  if (goldCross) score += 40;

  // MACD柱由负转正
  const barTurnPositive = macd[last] > 0 && macd[prev] <= 0;
  if (barTurnPositive) score += 25;

  // DIFF在0轴下方金叉（更强的底部信号）
  if (goldCross && diff[last] < 0) score += 15;

  // 底背离检测（价格创新低但MACD不创新低）
  const hasDivergence = detectBottomDivergence(candles, diff);
  if (hasDivergence) score += 20;

  // MACD柱缩短（能量衰减，底部特征）
  if (macd.length >= 3) {
    const prevBar = Math.abs(macd[prev]);
    const prevPrevBar = Math.abs(macd[prev - 1] ?? macd[prev]);
    if (prevBar < prevPrevBar && macd[last] > macd[prev]) score += 10;
  }

  return Math.min(score, 100);
}

/**
 * 底背离检测
 * 价格创新低，但MACD的diff值不创新低（看涨背离）
 */
function detectBottomDivergence(candles: Candle[], diffValues: number[]): boolean {
  if (candles.length < 20 || diffValues.length < 20) return false;

  // 找近期低点（最近30根K线内）
  const lookback = Math.min(30, candles.length - 1);
  const recentCandles = candles.slice(-lookback);
  const recentDiff = diffValues.slice(-lookback);

  const lowPoints: Array<{ idx: number; price: number; diff: number }> = [];
  for (let i = 1; i < recentCandles.length - 1; i++) {
    if (recentCandles[i].low < recentCandles[i - 1].low &&
        recentCandles[i].low < recentCandles[i + 1].low) {
      lowPoints.push({ idx: i, price: recentCandles[i].low, diff: recentDiff[i] });
    }
  }

  if (lowPoints.length < 2) return false;

  // 取最近两个低点
  const [p1, p2] = lowPoints.slice(-2);
  // 价格创新低，但diff不创新低（底背离）
  return p2.price < p1.price && p2.diff > p1.diff && p2.diff < 0;
}

/**
 * 将日线数据重采样为指定周期（用于模拟4h/3h/2h）
 * 每N根日线合并为一根
 */
function resampleCandles(dailyCandles: Candle[], barsPerCandle: number): Candle[] {
  if (dailyCandles.length === 0 || barsPerCandle <= 1) return dailyCandles;
  const result: Candle[] = [];
  for (let i = 0; i < dailyCandles.length; i += barsPerCandle) {
    const chunk = dailyCandles.slice(i, i + barsPerCandle);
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
 * 综合多时间框架CD抄底评分
 * 日线/4h/2h/1h，有任一时间框架出现抄底信号即加分
 */
export function scoreCDSignal(
  candlesDaily: Candle[],
  candles1h: Candle[],
  candles4h?: Candle[],
  candles2h?: Candle[]
): number {
  const signals: Array<{ score: number; weight: number; label: string }> = [];

  // 日线（最高权重）
  if (candlesDaily.length >= 26) {
    signals.push({ score: checkCDBottomSignal(candlesDaily), weight: 0.4, label: '日线' });
  }

  // 4小时（用日线重采样模拟，每5根日线≈1周）
  if (candles4h && candles4h.length >= 26) {
    signals.push({ score: checkCDBottomSignal(candles4h), weight: 0.25, label: '4h' });
  } else if (candlesDaily.length >= 52) {
    const pseudo4h = resampleCandles(candlesDaily, 2); // 2日线≈4h
    signals.push({ score: checkCDBottomSignal(pseudo4h), weight: 0.2, label: '4h(模拟)' });
  }

  // 2小时（用日线重采样）
  if (candles2h && candles2h.length >= 26) {
    signals.push({ score: checkCDBottomSignal(candles2h), weight: 0.2, label: '2h' });
  }

  // 1小时
  if (candles1h.length >= 26) {
    signals.push({ score: checkCDBottomSignal(candles1h), weight: 0.15, label: '1h' });
  }

  if (signals.length === 0) return 0;

  // 加权平均，同时如果任一高权重时间框架出现强信号则加成
  const totalWeight = signals.reduce((s, x) => s + x.weight, 0);
  let weightedScore = signals.reduce((s, x) => s + x.score * x.weight, 0) / totalWeight;

  // 多时间框架共振加成（多个时间框架同时出现信号）
  const strongSignals = signals.filter(x => x.score >= 60).length;
  if (strongSignals >= 2) weightedScore = Math.min(weightedScore * 1.2, 100);
  if (strongSignals >= 3) weightedScore = Math.min(weightedScore * 1.3, 100);

  return Math.min(weightedScore, 100);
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
  // 检查最近5根合并K线中是否有底分型
  const start = Math.max(1, merged.length - 5);
  for (let i = start; i < merged.length - 1; i++) {
    const prev = merged[i - 1];
    const curr = merged[i];
    const next = merged[i + 1];
    if (curr.low < prev.low && curr.low < next.low &&
        curr.high < prev.high && curr.high < next.high) {
      return true;
    }
  }
  return false;
}

export function checkChanLunSignal(candles: Candle[]): number {
  if (candles.length < 10) return 0;
  const merged = mergeCandles(candles);
  const hasBottomFenXing = findBottomFenXing(merged);
  const { diff } = calculateMACD(candles);
  const hasDivergence = detectBottomDivergence(candles, diff);

  if (hasBottomFenXing && hasDivergence) return 100;
  if (hasBottomFenXing) return 65;
  if (hasDivergence) return 45;
  return 0;
}

export function scoreChanLun(candlesDaily: Candle[], candles1h: Candle[]): number {
  let score = 0;
  let weight = 0;

  if (candlesDaily.length >= 10) {
    score += checkChanLunSignal(candlesDaily) * 0.7;
    weight += 0.7;
  }
  if (candles1h.length >= 10) {
    score += checkChanLunSignal(candles1h) * 0.3;
    weight += 0.3;
  }

  return weight > 0 ? Math.min(score / weight, 100) : 0;
}

// ============ 指标4: 买卖动能 ============
// 黄线 = 买入动能EMA，绿线 = 卖出动能EMA
// 买入信号：黄线上穿绿线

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

  const yellowLine = ema(buyMomentum, 5); // 黄线
  const greenLine = ema(sellMomentum, 5);  // 绿线
  const last = candles.length - 1;
  const prev = last - 1;

  // 黄线上穿绿线（金叉）
  const yellowCrossGreen = yellowLine[last] > greenLine[last] && yellowLine[prev] <= greenLine[prev];
  // 黄线持续在绿线上方
  const yellowAboveGreen = yellowLine[last] > greenLine[last];
  // 动能柱由负转正
  const barTurnPositive = (buyMomentum[last] - sellMomentum[last]) > 0 &&
                          (buyMomentum[prev] - sellMomentum[prev]) <= 0;

  if (yellowCrossGreen && barTurnPositive) return 100;
  if (yellowCrossGreen) return 80;
  if (yellowAboveGreen && barTurnPositive) return 70;
  if (yellowAboveGreen) return 40;
  return 0;
}

export function scoreMomentum(
  candles30m: Candle[],
  candles1h: Candle[],
  candlesDaily?: Candle[]
): number {
  let score = 0;
  let weight = 0;

  if (candles30m.length >= 20) {
    score += checkMomentumSignal(candles30m) * 0.5;
    weight += 0.5;
  }
  if (candles1h.length >= 20) {
    score += checkMomentumSignal(candles1h) * 0.5;
    weight += 0.5;
  }
  // 如果分钟数据不足，用日线
  if (weight < 0.3 && candlesDaily && candlesDaily.length >= 20) {
    score = checkMomentumSignal(candlesDaily);
    weight = 1;
  }

  return weight > 0 ? Math.min(score / weight, 100) : 0;
}

// ============ 指标5: 自适应趋势强度 (ATR) ============
// 通过 EMA 趋势 + RSI 动量 + 20 日突破构成复合趋势评分
export function checkAdaptiveTrendSignal(candles: Candle[]): number {
  if (candles.length < 55) return 0;
  const closes = candles.map(c => c.close);
  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);
  const rsi14 = calculateRSI(candles, 14);
  const i = candles.length - 1;

  let score = 0;
  if (closes[i] > ema50[i]) score += 20;
  if (ema20[i] > ema50[i]) score += 30;
  if (rsi14[i] >= 55 && rsi14[i - 1] < 55) score += 30;
  else if (rsi14[i] > 52) score += 15;

  const lookback = closes.slice(Math.max(0, i - 20), i);
  const prevHigh = lookback.length > 0 ? Math.max(...lookback) : closes[i];
  if (closes[i] > prevHigh) score += 20;

  return Math.min(score, 100);
}

// ============ 综合评分 ============

export interface ScoreResult {
  symbol: string;
  totalScore: number;
  ladderScore: number;
  cdScore: number;
  chanLunScore: number;
  momentumScore: number;
  adaptiveTrendScore: number;
  price: number;
  reasons: string[];
  signalDetails: {
    ladderCross30m: boolean;
    ladderCross1h: boolean;
    cdBottomDaily: boolean;
    cdBottom4h: boolean;
    cdBottom1h: boolean;
    chanLunBottom: boolean;
    momentumCross: boolean;
  };
}

export function calculateTotalScore(
  symbol: string,
  ladderScore: number,
  cdScore: number,
  chanLunScore: number,
  momentumScore: number,
  adaptiveTrendScore: number,
  price: number,
  signalDetails?: ScoreResult['signalDetails']
): ScoreResult {
  // 加权: 梯子30% + CD25% + 缠论20% + 动能10% + 自适应趋势15%
  const totalScore = ladderScore * 0.3 + cdScore * 0.25 + chanLunScore * 0.2 + momentumScore * 0.1 + adaptiveTrendScore * 0.15;
  const reasons: string[] = [];
  if (ladderScore >= 80) reasons.push('蓝梯突破黄梯（金叉）');
  else if (ladderScore >= 60) reasons.push('蓝梯在黄梯上方');
  if (cdScore >= 60) reasons.push('CD抄底信号');
  if (chanLunScore >= 65) reasons.push('底分型+底背离');
  else if (chanLunScore >= 45) reasons.push('缠论底背离');
  if (momentumScore >= 80) reasons.push('黄线上穿绿线');
  else if (momentumScore >= 40) reasons.push('买入动能偏强');
  if (adaptiveTrendScore >= 70) reasons.push('自适应趋势共振');

  return {
    symbol,
    totalScore,
    ladderScore,
    cdScore,
    chanLunScore,
    momentumScore,
    adaptiveTrendScore,
    price,
    reasons,
    signalDetails: signalDetails ?? {
      ladderCross30m: false,
      ladderCross1h: false,
      cdBottomDaily: false,
      cdBottom4h: false,
      cdBottom1h: false,
      chanLunBottom: false,
      momentumCross: false,
    },
  };
}

// ============ 卖出信号检测 ============

export function checkSellSignals(
  candles30m: Candle[],
  candles1h: Candle[],
  candlesDaily: Candle[]
): number {
  let sellScore = 0;

  // 梯子死叉（蓝梯下穿黄梯）
  const sellCandles = candles30m.length >= 30 ? candles30m : (candles1h.length >= 30 ? candles1h : candlesDaily);
  if (sellCandles.length >= 30) {
    const ladder = calculateLadder(sellCandles);
    if (ladder.length >= 3) {
      const last = ladder[ladder.length - 1];
      const prev = ladder[ladder.length - 2];
      // 蓝梯下穿黄梯（死叉）
      if (last.blueDn < last.yellowDn && prev.blueDn >= prev.yellowDn) sellScore += 50;
      // 蓝梯整体在黄梯下方
      else if (last.blueUp < last.yellowDn) sellScore += 35;
      // 价格跌破蓝梯下轨
      const lastCandle = sellCandles[sellCandles.length - 1];
      if (lastCandle.close < last.blueDn) sellScore += 20;
    }
  }

  // MACD死叉
  if (candlesDaily.length >= 26) {
    const { diff, dea, macd } = calculateMACD(candlesDaily);
    if (diff.length > 1) {
      const last = diff.length - 1;
      const prev = last - 1;
      if (diff[last] < dea[last] && diff[prev] >= dea[prev]) sellScore += 30;
      if (macd[last] < 0 && macd[prev] >= 0) sellScore += 20;
    }
  }

  // 动能转弱（绿线上穿黄线）
  const momentumCandles = candles30m.length >= 20 ? candles30m : (candles1h.length >= 20 ? candles1h : candlesDaily);
  if (momentumCandles.length >= 20) {
    const buyMomentum: number[] = [];
    const sellMomentum: number[] = [];
    for (let i = 0; i < momentumCandles.length; i++) {
      const c = momentumCandles[i];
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
    const last = momentumCandles.length - 1;
    const prev = last - 1;
    if (greenLine[last] > yellowLine[last] && greenLine[prev] <= yellowLine[prev]) sellScore += 15;
  }

  return Math.min(sellScore, 100);
}
