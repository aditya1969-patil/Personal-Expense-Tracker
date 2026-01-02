import Income from "../models/Income.js";
import Expense from "../models/Expense.js";
import mongoose from "mongoose";

// 📅 Helper for grouping months
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", 
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ---------------- MONTHLY SUMMARY ----------------
export const getMonthlySummary = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    // Income aggregation by month
    const incomeData = await Income.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { $month: "$transactionDate" },
          totalIncome: { $sum: "$amount" },
        },
      },
      { $sort: { "_id": 1 } },
    ]);

    // Expense aggregation by month
    const expenseData = await Expense.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { $month: "$transactionDate" },
          totalExpense: { $sum: "$amount" },
        },
      },
      { $sort: { "_id": 1 } },
    ]);

    // Combine both
    const summary = monthNames.map((name, index) => {
      const monthIndex = index + 1;
      const income = incomeData.find((i) => i._id === monthIndex)?.totalIncome || 0;
      const expense = expenseData.find((e) => e._id === monthIndex)?.totalExpense || 0;
      return { _id: monthIndex, month: name, totalIncome: income, totalExpense: expense };
    });

    res.status(200).json(summary);
  } catch (error) {
    console.error("Error fetching monthly summary:", error);
    res.status(500).json({ message: "Server Error" });
  }
};

// ---------------- YEARLY SUMMARY ----------------
export const getYearlySummary = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    // Income aggregation by year
    const incomeData = await Income.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { $year: "$transactionDate" },
          totalIncome: { $sum: "$amount" },
        },
      },
      { $sort: { "_id": 1 } },
    ]);

    // Expense aggregation by year
    const expenseData = await Expense.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: { $year: "$transactionDate" },
          totalExpense: { $sum: "$amount" },
        },
      },
      { $sort: { "_id": 1 } },
    ]);

    // Merge both into one array
    const years = [
      ...new Set([
        ...incomeData.map((i) => i._id),
        ...expenseData.map((e) => e._id),
      ]),
    ].sort((a, b) => a - b);

    const summary = years.map((year) => {
      const income = incomeData.find((i) => i._id === year)?.totalIncome || 0;
      const expense = expenseData.find((e) => e._id === year)?.totalExpense || 0;
      return { _id: year, totalIncome: income, totalExpense: expense };
    });

    res.status(200).json(summary);
  } catch (error) {
    console.error("Error fetching yearly summary:", error);
    res.status(500).json({ message: "Server Error" });
  }
};
