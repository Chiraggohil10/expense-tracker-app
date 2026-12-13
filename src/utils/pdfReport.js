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
 * Computes user spending totals and greedy settlement transfers (ketla kone levana/aapvana).
 */
export function computeSettlementReport(expenses = [], splitUsers = []) {
  const userMap = new Map();

  splitUsers.forEach((u) => {
    if (u?._id) {
      userMap.set(u._id, {
        userId: u._id,
        name: u.name || 'User',
        count: 0,
        paid: 0,
      });
    }
  });

  let totalAmount = 0;

  expenses.forEach((exp) => {
    const amt = Number(exp.amount) || 0;
    totalAmount += amt;

    const uid = exp.addedBy?._id || exp.addedBy;
    const uname = exp.addedBy?.name || 'User';

    if (uid && !userMap.has(uid) && splitUsers.length === 0) {
      userMap.set(uid, { userId: uid, name: uname, count: 0, paid: 0 });
    }

    if (uid && userMap.has(uid)) {
      const entry = userMap.get(uid);
      entry.count += 1;
      entry.paid += amt;
    }
  });

  totalAmount = round2(totalAmount);
  const participants = Array.from(userMap.values());
  const participantCount = participants.length;
  const equalShare =
    participantCount > 0 ? round2(totalAmount / participantCount) : 0;

  const creditors = [];
  const debtors = [];

  const userSummaries = participants
    .map((p) => {
      const paid = round2(p.paid);
      const net = round2(paid - equalShare);
      let balanceType = 'settled';
      let balanceText = 'Settled';

      if (participantCount > 1) {
        if (net > 0.01) {
          balanceType = 'receive';
          balanceText = `+${formatCurrency(net)} (Levana)`;
          creditors.push({ name: p.name, rem: net });
        } else if (net < -0.01) {
          const owe = round2(Math.abs(net));
          balanceType = 'pay';
          balanceText = `-${formatCurrency(owe)} (Aapvana)`;
          debtors.push({ name: p.name, rem: owe });
        }
      } else {
        balanceText = formatCurrency(paid);
      }

      return {
        userId: p.userId,
        name: p.name,
        count: String(p.count),
        paid,
        paidFormatted: formatCurrency(paid),
        shareFormatted: participantCount > 1 ? formatCurrency(equalShare) : '-',
        net,
        balanceType,
        balanceText,
      };
    })
    .sort((a, b) => b.paid - a.paid);

  creditors.sort((a, b) => b.rem - a.rem);
  debtors.sort((a, b) => b.rem - a.rem);

  const settlements = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const cred = creditors[ci];
    const debt = debtors[di];
    const transfer = round2(Math.min(cred.rem, debt.rem));

    if (transfer > 0.01) {
      settlements.push({
        from: debt.name,
        to: cred.name,
        amount: transfer,
        amountFormatted: formatCurrency(transfer),
      });
    }

    cred.rem = round2(cred.rem - transfer);
    debt.rem = round2(debt.rem - transfer);

    if (cred.rem <= 0.01) {
      ci += 1;
    }
    if (debt.rem <= 0.01) {
      di += 1;
    }
  }

  return {
    totalAmount,
    totalCount: expenses.length,
    equalShare,
    participantCount,
    userSummaries,
    settlements,
  };
}

/**
 * Formats report data and invokes native Android PdfGenerator module.
 */
export async function generateExpensePdf({
  expenses = [],
  splitUsers = [],
  filterSummary = 'All Businesses • All Dates',
  mode = 'share',
}) {
  const { PdfGenerator } = NativeModules;
  if (!PdfGenerator) {
    throw new Error('PDF generator is not available on this device');
  }

  const report = computeSettlementReport(expenses, splitUsers);

  const payload = {
    title: 'Expense & Settlement Report',
    filterSummary,
    generatedAt: formatDisplayDateTime(new Date().toISOString()),
    totalCount: String(report.totalCount),
    totalAmountFormatted: formatCurrency(report.totalAmount),
    perPersonShareFormatted:
      report.participantCount > 1
        ? formatCurrency(report.equalShare)
        : report.totalCount > 0
        ? formatCurrency(report.totalAmount)
        : '₹0',
    userSummaries: report.userSummaries,
    settlements: report.settlements,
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
