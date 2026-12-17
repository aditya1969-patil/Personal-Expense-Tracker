import { round2 } from "./money.js";

// All month/year grouping is in Asia/Kolkata (IST), the user's timezone.
// An entry at 2026-01-31T20:00Z is 2026-02-01 01:30 IST, so it counts in
// February, matching what the user sees in Transaction History.
export const TIME_ZONE = "Asia/Kolkata";

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
});

export const istYearMonth = (date) => {
  const parts = Object.fromEntries(
    partsFormatter.formatToParts(new Date(date)).map((p) => [p.type, p.value])
  );
  return { year: Number(parts.year), month: Number(parts.month) };
};

export const currentIstYear = () => istYearMonth(new Date()).year;

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// 12 entries for ONE year only — Jan 2025 and Jan 2026 never merge.
export const summarizeMonthly = (incomes, expenses, year) => {
  const summary = monthNames.map((month, index) => ({
    _id: index + 1,
    month,
    year,
    totalIncome: 0,
    totalExpense: 0,
  }));
  for (const item of incomes) {
    const { year: y, month } = istYearMonth(item.transactionDate);
    if (y === year) summary[month - 1].totalIncome += Number(item.amount) || 0;
  }
  for (const item of expenses) {
    const { year: y, month } = istYearMonth(item.transactionDate);
    if (y === year) summary[month - 1].totalExpense += Number(item.amount) || 0;
  }
  for (const entry of summary) {
    entry.totalIncome = round2(entry.totalIncome);
    entry.totalExpense = round2(entry.totalExpense);
  }
  return summary;
};

export const summarizeYearly = (incomes, expenses) => {
  const byYear = new Map();
  const bucket = (year) => {
    if (!byYear.has(year))
      byYear.set(year, { _id: year, totalIncome: 0, totalExpense: 0 });
    return byYear.get(year);
  };
  for (const item of incomes)
    bucket(istYearMonth(item.transactionDate).year).totalIncome +=
      Number(item.amount) || 0;
  for (const item of expenses)
    bucket(istYearMonth(item.transactionDate).year).totalExpense +=
      Number(item.amount) || 0;
  return [...byYear.values()]
    .sort((a, b) => a._id - b._id)
    .map((entry) => ({
      ...entry,
      totalIncome: round2(entry.totalIncome),
      totalExpense: round2(entry.totalExpense),
    }));
};
