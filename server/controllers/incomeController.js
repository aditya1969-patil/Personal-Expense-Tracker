import Income from "../models/Income.js";
import { parsePositiveAmount } from "../utils/money.js";
import { isValidId, parseValidDate, sendValidationError } from "../utils/validate.js";

export const INCOME_CATEGORIES = [
  "Salary", "Bonus", "Freelance", "Investment", "Gift", "General",
];

const validateIncomeInput = (body, { partial = false } = {}) => {
  const values = {};

  if (!partial || body.amount !== undefined) {
    const amount = parsePositiveAmount(body.amount);
    if (amount === null)
      return { error: "Amount must be a number greater than 0" };
    values.amount = amount;
  }
  if (body.category !== undefined) {
    if (!INCOME_CATEGORIES.includes(body.category))
      return { error: "Please select a valid category" };
    values.category = body.category;
  } else if (!partial) {
    values.category = "General";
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

export const addIncome = async (req, res) => {
  try {
    const { error, values } = validateIncomeInput(req.body ?? {});
    if (error) return res.status(400).json({ success: false, message: error });

    // Offline sync dedupe: same clientId from same user = same entry.
    const clientId =
      typeof req.body?.clientId === "string" && req.body.clientId.trim()
        ? req.body.clientId.trim().slice(0, 100)
        : undefined;
    if (clientId) {
      const existing = await Income.findOne({ userId: req.user.id, clientId });
      if (existing)
        return res.status(200).json({
          success: true,
          message: "Income already synced",
          data: existing,
          deduped: true,
        });
    }
    let income;
    try {
      income = await Income.create({
        ...values,
        ...(clientId ? { clientId } : {}),
        userId: req.user.id,
        userEmail: req.user.email,
      });
    } catch (err) {
      // Lost a race with a concurrent retry: return the winner.
      if (err?.code === 11000 && clientId) {
        const existing = await Income.findOne({ userId: req.user.id, clientId });
        if (existing)
          return res.status(200).json({
            success: true,
            message: "Income already synced",
            data: existing,
            deduped: true,
          });
      }
      throw err;
    }

    res.status(201).json({
      success: true,
      message: "Income added successfully",
      data: income,
    });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Add Income Error:", error);
    res.status(500).json({ success: false, message: "Failed to add income" });
  }
};

export const getIncomes = async (req, res) => {
  try {
    const incomes = await Income.find({ userId: req.user.id })
      .sort({ transactionDate: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: incomes.length,
      data: incomes,
    });
  } catch (error) {
    console.error("Get Incomes Error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch incomes" });
  }
};

export const updateIncome = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id))
      return res.status(400).json({ success: false, message: "Invalid income id" });

    const { error, values } = validateIncomeInput(req.body ?? {}, { partial: true });
    if (error) return res.status(400).json({ success: false, message: error });
    if (Object.keys(values).length === 0)
      return res.status(400).json({ success: false, message: "Nothing to update" });

    const income = await Income.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      values,
      { new: true, runValidators: true }
    );

    if (!income)
      return res.status(404).json({ success: false, message: "Income not found" });

    res.status(200).json({
      success: true,
      message: "Income updated successfully",
      data: income,
    });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Update Income Error:", error);
    res.status(500).json({ success: false, message: "Failed to update income" });
  }
};

export const deleteIncome = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidId(id))
      return res.status(400).json({ success: false, message: "Invalid income id" });

    const income = await Income.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!income)
      return res.status(404).json({ success: false, message: "Income not found" });

    res.status(200).json({ success: true, message: "Income deleted successfully" });
  } catch (error) {
    if (sendValidationError(res, error)) return;
    console.error("Delete Income Error:", error);
    res.status(500).json({ success: false, message: "Failed to delete income" });
  }
};
