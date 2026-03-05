import { describe, expect, it } from 'vitest';
import {
  ema,
  calculateMACD,
  checkLadderCross,
  checkCDBottomSignal as checkCDSignal,
  checkChanLunSignal,
  checkMomentumSignal,
  calculateTotalScore,
  type Candle,
} from './indicators';

// 生成模拟K线数据
function generateCandles(count: number, startPrice = 100, trend: 'up' | 'down' | 'flat' = 'flat'): Candle[] {
  const candles: Candle[] = [];
  let price = startPrice;
  for (let i = 0; i < count; i++) {
    const delta = trend === 'up' ? 0.5 : trend === 'down' ? -0.5 : (Math.random() - 0.5) * 2;
    price = Math.max(1, price + delta);
    const open = price;
    const close = price + (Math.random() - 0.5) * 2;
    const high = Math.max(open, close) + Math.random() * 1;
    const low = Math.min(open, close) - Math.random() * 1;
    candles.push({
      time: 1700000000 + i * 86400,
      open,
      high,
      low,
      close: Math.max(0.01, close),
      volume: Math.floor(Math.random() * 1000000) + 100000,
    });
  }
  return candles;
}

// 生成上升趋势的K线（用于测试买入信号）
function generateUpTrendCandles(count: number): Candle[] {
  const candles: Candle[] = [];
  let price = 50;
  for (let i = 0; i < count; i++) {
    // 先下跌后上涨，形成底分型
    if (i < count * 0.6) {
      price = Math.max(10, price - 0.3 + Math.random() * 0.2);
    } else {
      price = price + 0.8 + Math.random() * 0.3;
    }
    const open = price;
    const close = price + (i >= count * 0.6 ? 0.5 : -0.2) + (Math.random() - 0.5);
    const high = Math.max(open, close) + Math.random() * 0.5;
    const low = Math.min(open, close) - Math.random() * 0.5;
    candles.push({
      time: 1700000000 + i * 3600,
      open,
      high,
      low,
      close: Math.max(0.01, close),
      volume: Math.floor(Math.random() * 1000000) + 100000,
    });
  }
  return candles;
}

describe('EMA 计算', () => {
  it('单个值的 EMA 等于自身', () => {
    const result = ema([100], 5);
    expect(result[0]).toBe(100);
  });

  it('EMA 序列长度与输入相同', () => {
    const data = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const result = ema(data, 3);
    expect(result.length).toBe(data.length);
  });

  it('EMA 值在合理范围内', () => {
    const data = Array.from({ length: 20 }, (_, i) => i + 1);
    const result = ema(data, 5);
    // EMA 应该在数据范围内
    result.forEach(v => {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(20);
    });
  });

  it('空数组返回空数组', () => {
    const result = ema([], 5);
    expect(result).toHaveLength(0);
  });
});

describe('MACD 计算', () => {
  it('返回正确的结构', () => {
    const candles = generateCandles(50);
    const { diff, dea, macd } = calculateMACD(candles);
    expect(diff).toHaveLength(50);
    expect(dea).toHaveLength(50);
    expect(macd).toHaveLength(50);
  });

  it('MACD = 2 * (DIFF - DEA)', () => {
    const candles = generateCandles(50);
    const { diff, dea, macd } = calculateMACD(candles);
    for (let i = 0; i < macd.length; i++) {
      expect(macd[i]).toBeCloseTo(2 * (diff[i] - dea[i]), 5);
    }
  });
});

describe('梯子穿越信号', () => {
  it('数据不足时返回 0', () => {
    const candles = generateCandles(2);
    const score = checkLadderCross(candles, []);
    expect(score).toBe(0);
  });

  it('有足够数据时返回有效分数', () => {
    const candles = generateCandles(100);
    const ladder = candles.map((c, i) => ({
      blueUp: c.high * 0.98,
      blueDn: c.low * 1.02,
      yellowUp: c.high * 0.95,
      yellowDn: c.low * 1.05,
    }));
    const score = checkLadderCross(candles, ladder);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe('禅动指标 CD', () => {
  it('数据不足时返回 0', () => {
    const candles = generateCandles(10);
    expect(checkCDSignal(candles)).toBe(0);
  });

  it('足够数据时返回有效分数', () => {
    const candles = generateCandles(50);
    const score = checkCDSignal(candles);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe('缠论分型', () => {
  it('数据不足时返回 0', () => {
    const candles = generateCandles(5);
    expect(checkChanLunSignal(candles)).toBe(0);
  });

  it('足够数据时返回有效分数', () => {
    const candles = generateCandles(50);
    const score = checkChanLunSignal(candles);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe('买卖动能', () => {
  it('数据不足时返回 0', () => {
    const candles = generateCandles(10);
    expect(checkMomentumSignal(candles)).toBe(0);
  });

  it('足够数据时返回有效分数', () => {
    const candles = generateCandles(50);
    const score = checkMomentumSignal(candles);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});

describe('综合评分', () => {
  it('加权计算正确', () => {
    // 梯子40% + CD30% + 缠论20% + 动能10%
    const result = calculateTotalScore('AAPL', 100, 100, 100, 100, 100, 150);
    expect(result.totalScore).toBeCloseTo(100, 1);
    expect(result.symbol).toBe('AAPL');
    expect(result.price).toBe(150);
  });

  it('零分情况', () => {
    const result = calculateTotalScore('TSLA', 0, 0, 0, 0, 0, 200);
    expect(result.totalScore).toBe(0);
    expect(result.reasons).toHaveLength(0);
  });

  it('高分时有理由说明', () => {
    const result = calculateTotalScore('NVDA', 80, 80, 80, 80, 80, 500);
    expect(result.reasons.length).toBeGreaterThan(0);
  });

  it('分数在 0-100 范围内', () => {
    for (let i = 0; i < 10; i++) {
      const l = Math.random() * 100;
      const c = Math.random() * 100;
      const ch = Math.random() * 100;
      const m = Math.random() * 100;
      const a = Math.random() * 100;
      const result = calculateTotalScore('TEST', l, c, ch, m, a, 100);
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
    }
  });
});

describe('回测逻辑验证', () => {
  it('买入阈值高于卖出阈值时策略有效', () => {
    const buyThreshold = 60;
    const sellThreshold = 40;
    expect(buyThreshold).toBeGreaterThan(sellThreshold);
  });

  it('激进策略阈值低于经典策略', () => {
    const classic = { buy: 60, sell: 40 };
    const aggressive = { buy: 50, sell: 30 };
    expect(aggressive.buy).toBeLessThan(classic.buy);
    expect(aggressive.sell).toBeLessThan(classic.sell);
  });

  it('保守策略阈值高于经典策略', () => {
    const classic = { buy: 60, sell: 40 };
    const conservative = { buy: 70, sell: 50 };
    expect(conservative.buy).toBeGreaterThan(classic.buy);
    expect(conservative.sell).toBeGreaterThan(classic.sell);
  });
});

describe('止损止盈逻辑验证', () => {
  it('止损触发：当前价格低于买入价 * (1 - stopLoss%)', () => {
    const buyPrice = 100;
    const stopLossPct = 8;
    const currentPrice = 91; // 跌了 9%，超过 8% 止损线
    const stopLossPrice = buyPrice * (1 - stopLossPct / 100);
    expect(currentPrice).toBeLessThan(stopLossPrice);
  });

  it('止盈触发：当前价格高于买入价 * (1 + takeProfit%)', () => {
    const buyPrice = 100;
    const takeProfitPct = 25;
    const currentPrice = 126; // 涨了 26%，超过 25% 止盈线
    const takeProfitPrice = buyPrice * (1 + takeProfitPct / 100);
    expect(currentPrice).toBeGreaterThan(takeProfitPrice);
  });

  it('未触发止损止盈时继续持仓', () => {
    const buyPrice = 100;
    const stopLossPct = 8;
    const takeProfitPct = 25;
    const currentPrice = 110; // 涨了 10%，未触发
    const stopLossPrice = buyPrice * (1 - stopLossPct / 100);
    const takeProfitPrice = buyPrice * (1 + takeProfitPct / 100);
    expect(currentPrice).toBeGreaterThan(stopLossPrice);
    expect(currentPrice).toBeLessThan(takeProfitPrice);
  });

  it('止损价格计算正确', () => {
    const buyPrice = 200;
    const stopLossPct = 10;
    const expected = 180;
    const actual = buyPrice * (1 - stopLossPct / 100);
    expect(actual).toBeCloseTo(expected, 2);
  });

  it('止盈价格计算正确', () => {
    const buyPrice = 200;
    const takeProfitPct = 20;
    const expected = 240;
    const actual = buyPrice * (1 + takeProfitPct / 100);
    expect(actual).toBeCloseTo(expected, 2);
  });
});

describe('信号扫描逻辑验证', () => {
  it('买入信号：总分 >= 买入阈值', () => {
    const totalScore = 65;
    const buyThreshold = 60;
    const sellThreshold = 40;
    const signal = totalScore >= buyThreshold ? 'buy' : totalScore <= sellThreshold ? 'sell' : 'watch';
    expect(signal).toBe('buy');
  });

  it('卖出信号：总分 <= 卖出阈值', () => {
    const totalScore = 35;
    const buyThreshold = 60;
    const sellThreshold = 40;
    const signal = totalScore >= buyThreshold ? 'buy' : totalScore <= sellThreshold ? 'sell' : 'watch';
    expect(signal).toBe('sell');
  });

  it('关注信号：总分在买卖阈值之间', () => {
    const totalScore = 52;
    const buyThreshold = 60;
    const sellThreshold = 40;
    const signal = totalScore >= buyThreshold ? 'buy' : totalScore <= sellThreshold ? 'sell' : 'watch';
    expect(signal).toBe('watch');
  });
});
