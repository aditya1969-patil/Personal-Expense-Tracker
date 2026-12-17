import Income from "../models/Income.js";
import Expense from "../models/Expense.js";
import {
  currentIstYear,
  summarizeMonthly,
  summarizeYearly,
} from "../utils/summary.js";

// Personal-scale data: fetch only amount+date and group in JS so month/year
// boundaries follow Asia/Kolkata exactly (same logic the tests cover).
const fetchAmounts = (Model, userId) =>
  Model.find({ userId }).select("amount transactionDate").lean();

// GET /api/summary/monthly?year=2026  (defaults to current IST year)
export const getMonthlySummary = async (req, res) => {
  try {
    const requested = Number(req.query.year);
    const year =
      Number.isInteger(requested) && requested >= 1970 && requested <= 9999
        ? requested
        : currentIstYear();

    const [incomes, expenses] = await Promise.all([
      fetchAmounts(Income, req.user.id),
      fetchAmounts(Expense, req.user.id),
    ]);

    res.status(200).json(summarizeMonthly(incomes, expenses, year));
  } catch (error) {
    console.error("Error fetching monthly summary:", error);
    res.status(500).json({ success: false, message: "Failed to fetch monthly summary" });
  }
};

export const getYearlySummary = async (req, res) => {
  try {
    const [incomes, expenses] = await Promise.all([
      fetchAmounts(Income, req.user.id),
      fetchAmounts(Expense, req.user.id),
    ]);

    res.status(200).json(summarizeYearly(incomes, expenses));
  } catch (error) {
    console.error("Error fetching yearly summary:", error);
    res.status(500).json({ success: false, message: "Failed to fetch yearly summary" });
  }
};
