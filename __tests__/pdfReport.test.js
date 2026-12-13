import { computeSettlementReport } from '../src/utils/pdfReport';

describe('computeSettlementReport', () => {
  test('calculates equal split and settlement between 2 users', () => {
    const users = [
      { _id: 'u1', name: 'Chirag' },
      { _id: 'u2', name: 'User 2' },
    ];
    const expenses = [
      { amount: 5000, addedBy: { _id: 'u1', name: 'Chirag' } },
      { amount: 3000, addedBy: { _id: 'u2', name: 'User 2' } },
    ];

    const report = computeSettlementReport(expenses, users);
    expect(report.totalAmount).toBe(8000);
    expect(report.equalShare).toBe(4000);
    expect(report.settlements).toEqual([
      {
        from: 'User 2',
        to: 'Chirag',
        amount: 1000,
        amountFormatted: '₹1,000',
      },
    ]);
  });

  test('handles participant with 0 expenses in split', () => {
    const users = [
      { _id: 'u1', name: 'Chirag' },
      { _id: 'u2', name: 'Parth' },
    ];
    const expenses = [
      { amount: 5000, addedBy: { _id: 'u1', name: 'Chirag' } },
    ];

    const report = computeSettlementReport(expenses, users);
    expect(report.totalAmount).toBe(5000);
    expect(report.equalShare).toBe(2500);
    expect(report.settlements).toEqual([
      {
        from: 'Parth',
        to: 'Chirag',
        amount: 2500,
        amountFormatted: '₹2,500',
      },
    ]);
  });
});
