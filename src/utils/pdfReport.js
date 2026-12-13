import { NativeModules } from 'react-native';
import {
  formatCurrency,
  formatDisplayDate,
  formatDisplayDateTime,
} from './formatters';

function round2(val) {
  return Math.round((Number(val) || 0) * 100) / 100;
}

/**
 * Computes per-user and per-business totals (amount each user has to receive from the business).
 * Does NOT split or settle between users.
 */
export function computeBusinessExpenseReport(expenses = []) {
  const userMap = new Map();
  const businessMap = new Map();
  let totalAmount = 0;

  expenses.forEach((exp) => {
    const amt = Number(exp.amount) || 0;
    totalAmount += amt;

    const uid = exp.addedBy?._id || exp.addedBy || 'unknown';
    const uname = exp.addedBy?.name || 'User';

    if (!userMap.has(uid)) {
      userMap.set(uid, { userId: uid, name: uname, count: 0, total: 0 });
    }
    const uEntry = userMap.get(uid);
    uEntry.count += 1;
    uEntry.total += amt;

    const bid = exp.businessId?._id || exp.businessId || 'unknown';
    const bname = exp.businessId?.name || 'Business';
    if (!businessMap.has(bid)) {
      businessMap.set(bid, {
        businessId: bid,
        businessName: bname,
        total: 0,
        count: 0,
        users: new Map(),
      });
    }
    const bEntry = businessMap.get(bid);
    bEntry.count += 1;
    bEntry.total += amt;
    if (!bEntry.users.has(uid)) {
      bEntry.users.set(uid, { userId: uid, name: uname, count: 0, total: 0 });
    }
    const buEntry = bEntry.users.get(uid);
    buEntry.count += 1;
    buEntry.total += amt;
  });

  totalAmount = round2(totalAmount);

  const userSummaries = Array.from(userMap.values())
    .map((u) => {
      const total = round2(u.total);
      return {
        userId: u.userId,
        name: u.name,
        count: String(u.count),
        total,
        totalFormatted: formatCurrency(total),
      };
    })
    .sort((a, b) => b.total - a.total);

  const businessSummaries = Array.from(businessMap.values())
    .map((b) => ({
      businessId: b.businessId,
      businessName: b.businessName,
      count: String(b.count),
      total: round2(b.total),
      totalFormatted: formatCurrency(round2(b.total)),
      users: Array.from(b.users.values())
        .map((u) => ({
          userId: u.userId,
          name: u.name,
          count: String(u.count),
          total: round2(u.total),
          totalFormatted: formatCurrency(round2(u.total)),
        }))
        .sort((a, b2) => b2.total - a.total),
    }))
    .sort((a, b) => b.total - a.total);

  return {
    totalAmount,
    totalCount: expenses.length,
    userCount: userSummaries.length,
    userSummaries,
    businessSummaries,
  };
}

/**
 * Formats report data and invokes native Android PdfGenerator module.
 */
export async function generateExpensePdf({
  expenses = [],
  filterSummary = 'All Businesses • All Dates',
  mode = 'share',
}) {
  const { PdfGenerator } = NativeModules;
  if (!PdfGenerator) {
    throw new Error('PDF generator is not available on this device');
  }

  const report = computeBusinessExpenseReport(expenses);

  const payload = {
    title: 'Business Expense Report',
    filterSummary,
    generatedAt: formatDisplayDateTime(new Date().toISOString()),
    totalCount: String(report.totalCount),
    totalAmountFormatted: formatCurrency(report.totalAmount),
    userCount: String(report.userCount),
    userSummaries: report.userSummaries,
    businessSummaries: report.businessSummaries,
    expenses: expenses.map((exp) => ({
      date: formatDisplayDate(exp.createdAt),
      expenseName: exp.expenseName || '-',
      businessName: exp.businessId?.name || '-',
      addedByName: exp.addedBy?.name || 'User',
      amountFormatted: formatCurrency(exp.amount),
    })),
  };

  return PdfGenerator.generateReportPdf(JSON.stringify(payload), mode);
}
