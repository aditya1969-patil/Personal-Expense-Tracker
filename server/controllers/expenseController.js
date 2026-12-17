import Expense from "../models/Expense.js";
import { parsePositiveAmount } from "../utils/money.js";
import { isValidId, parseValidDate, sendValidationError } from "../utils/validate.js";

export const EXPENSE_CATEGORIES = [
  "Food", "Travel", "Shopping", "Bills", "Entertainment",
  "Healthcare", "Education", "Transportation", "Utilities", "Other",
];

// Validate the fields present in body. Returns { error } or { values }.
const validateExpenseInput = (body, { partial = false } = {}) => {
  const values = {};

  if (!partial || body.amount !== undefined) {
    const amount = parsePositiveAmount(body.amount);
    if (amount === null)
      return { error: "Amount must be a number greater than 0" };
    values.amount = amount;
  }
  if (!partial || body.category !== undefined) {
    if (!EXPENSE_CATEGORIES.includes(body.category))
      return { error: "Please select a valid category" };
    values.category = body.category;
    if (body.category === "Other") {
      const custom = typeof body.customCategory === "string"
        ? body.customCategory.trim() : "";
      if (!custom)
        return { error: "Custom category is required when category is 'Other'" };
      values.customCategory = custom;
    } else {
      values.customCategory = undefined;
    }
  } else if (body.customCategory !== undefined) {
    values.customCategory = body.customCategory;
  }
  if (!partial || body.transactionDate !== undefined) {
    const transactionDate = parseValidDate(body.transactionDate);
    if (!transactionDate) return { error: "A valid transaction date is required" };
    values.transactionDate = transactionDate;
  }
  if (body.description !== undefined) {
    values.description =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim()
        : "No description";
  } else if (!partial) {
    values.description = "No description";
  }
  return { values };
};

export const addExpense = async (req, res) => {
  try {
    const { error, values } = validateExpenseInput(req.body ?? {});
    if (error) return res.status(400).json({ success: false, message: error });

    // Offline sync dedupe: same clientId from same user = same entry.
    const clientId =
      typeof req.body?.clientId === "string" && req.body.clientId.trim()
        ? req.body.clientId.trim().slice(0, 100)
        : undefined;
    if (clientId) {
      const existing = await Expense.findOne({ userId: req.user.id, clientId });
      if (existing)
        return res.status(200).json({
          success: true,
          message: "Expense already synced",
          data: existing,
          deduped: true,
        });
    }
    let expense;
    try {
      expense = await Expense.create({
        ...values,
        ...(clientId ? { clientId } : {}),
        userId: req.user.id,
        userEmail: req.user.email,
      });
    } catch (err) {
      // Lost a race with a concurrent retry: return the winner.
      if (err?.code === 11000 && clientId) {
        const existing = await Expense.findOne({ userId: req.user.id, clientId });
        if (existing)
          return res.status(200).json({
            success: true,
            message: "Expense already synced",
            data: existing,
            deduped: true,
          });
      }
      throw err;
    }

    res.status(201).json({
      success: true,
      message: "Expense added successfully",
      data: expense,
    });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Add Expense Error:", error);
    res.status(500).json({ success: false, message: "Failed to add expense" });
  }
};

export const getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.user.id })
      .sort({ transactionDate: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: expenses.length,
      data: expenses,
    });
  } catch (error) {
    console.error("Get Expenses Error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch expenses" });
  }
};

export const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id))
      return res.status(400).json({ success: false, message: "Invalid expense id" });

    const { error, values } = validateExpenseInput(req.body ?? {}, { partial: true });
    if (error) return res.status(400).json({ success: false, message: error });
    if (Object.keys(values).length === 0)
      return res.status(400).json({ success: false, message: "Nothing to update" });

    const expense = await Expense.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      values,
      { new: true, runValidators: true }
    );

    if (!expense)
      return res.status(404).json({ success: false, message: "Expense not found" });

    res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: expense,
    });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Update Expense Error:", error);
    res.status(500).json({ success: false, message: "Failed to update expense" });
  }
};

export const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id))
      return res.status(400).json({ success: false, message: "Invalid expense id" });

    const expense = await Expense.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!expense)
      return res.status(404).json({ success: false, message: "Expense not found" });

    res.status(200).json({ success: true, message: "Expense deleted successfully" });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Delete Expense Error:", error);
    res.status(500).json({ success: false, message: "Failed to delete expense" });
  }
};
