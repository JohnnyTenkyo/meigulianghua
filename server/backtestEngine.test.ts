import { describe, expect, it } from 'vitest';
import { calculateTradingFees, getAffordableInvestAmount } from './backtestEngine';

describe('getAffordableInvestAmount', () => {
  it('会为手续费预留现金，避免满仓订单被跳过', () => {
    const cash = 10000;
    const targetInvestAmount = 10000;
    const price = 100;

    const investAmount = getAffordableInvestAmount(targetInvestAmount, cash, price);
    const quantity = investAmount / price;
    const fees = calculateTradingFees(quantity, investAmount).total;

    expect(investAmount).toBeLessThan(cash);
    expect(investAmount + fees).toBeLessThanOrEqual(cash);
    expect(investAmount).toBeGreaterThan(0);
  });

  it('价格无效时返回 0', () => {
    const cash = 50;
    const investAmount = getAffordableInvestAmount(100, cash, 0);
    expect(investAmount).toBe(0);
  });
});
