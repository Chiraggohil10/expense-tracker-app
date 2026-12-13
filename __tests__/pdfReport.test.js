import { computeBusinessExpenseReport } from '../src/utils/pdfReport';

describe('computeBusinessExpenseReport', () => {
  test('calculates per-user and per-business receivable totals without splitting between users', () => {
    const expenses = [
      {
        amount: 5000,
        businessId: { _id: 'b1', name: 'Business A' },
        addedBy: { _id: 'u1', name: 'Chirag' },
      },
      {
        amount: 3000,
        businessId: { _id: 'b1', name: 'Business A' },
        addedBy: { _id: 'u2', name: 'Parth' },
      },
      {
        amount: 2000,
        businessId: { _id: 'b2', name: 'Business B' },
        addedBy: { _id: 'u1', name: 'Chirag' },
      },
    ];

    const report = computeBusinessExpenseReport(expenses);
    expect(report.totalAmount).toBe(10000);
    expect(report.totalCount).toBe(3);
    expect(report.userCount).toBe(2);
    expect(report.userSummaries).toEqual([
      {
        userId: 'u1',
        name: 'Chirag',
        count: '2',
        total: 7000,
        totalFormatted: '₹7,000',
      },
      {
        userId: 'u2',
        name: 'Parth',
        count: '1',
        total: 3000,
        totalFormatted: '₹3,000',
      },
    ]);
    expect(report.businessSummaries.length).toBe(2);
    expect(report.businessSummaries[0].totalFormatted).toBe('₹8,000');
  });
});
