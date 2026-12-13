import {
  formatCurrency,
  formatDisplayDate,
  toApiDateString,
} from '../src/utils/formatters';

describe('mobile formatters', () => {
  test('formats Indian currency cleanly', () => {
    expect(formatCurrency(500)).toBe('₹500');
    expect(formatCurrency(5000)).toBe('₹5,000');
    expect(formatCurrency(125.5)).toBe('₹125.50');
  });

  test('formats ISO and YYYY-MM-DD dates as DD-MM-YYYY', () => {
    expect(formatDisplayDate('2026-12-13')).toBe('13-12-2026');
    expect(formatDisplayDate('2026-12-13T00:00:00.000Z')).toBe('13-12-2026');
  });

  test('formats Date object to YYYY-MM-DD', () => {
    const d = new Date(2026, 11, 13);
    expect(toApiDateString(d)).toBe('2026-12-13');
  });
});
