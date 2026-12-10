import { describe, expect, it } from 'vitest';
import { calculateTotalPrice, formatMoney } from '../../src/shared/utils/money';

describe('Money Decimal utilities', () => {
  it('computes exact total price without floating-point drift', () => {
    const total = calculateTotalPrice('19.99', 3);
    expect(formatMoney(total)).toBe('59.97');
  });

  it('handles 0.1 + 0.2 style decimal precision cleanly', () => {
    const total = calculateTotalPrice('0.10', 3);
    expect(formatMoney(total)).toBe('0.30');
  });
});
