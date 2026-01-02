import Expense from "../models/Expense.js";

export const addExpense = async (req, res) => {
  try {
    const { amount, description, category, customCategory, transactionDate } = req.body;

    // Validation
    if (!amount || !category || !transactionDate) {
      return res.status(400).json({
        success: false,
        message: "Amount, category, and transaction date are required",
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than 0",
      });
    }

    if (category === "Other" && !customCategory) {
      return res.status(400).json({
        success: false,
        message: "Custom category is required when category is 'Other'",
      });
    }

    const expense = await Expense.create({
      amount: parseFloat(amount),
      description: description || "No description",
      category,
      customCategory: category === "Other" ? customCategory : undefined,
      transactionDate: new Date(transactionDate),
      userId: req.user.id,
      userEmail: req.user.email,
    });

    res.status(201).json({
      success: true,
      message: "Expense added successfully",
      data: expense,
    });
  } catch (error) {
    console.error("Add Expense Error:", error);

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(", "),
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to add expense",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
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
    res.status(500).json({
      success: false,
      message: "Failed to fetch expenses",
    });
  }
};


// ✅ Update Expense
export const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, description, category, customCategory, transactionDate } = req.body;

    const expense = await Expense.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      {
        amount: parseFloat(amount),
        description,
        category,
        customCategory,
        transactionDate: new Date(transactionDate),
      },
      { new: true }
    );

    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }

    res.status(200).json({
      success: true,
      message: "Expense updated successfully",
      data: expense,
    });
  } catch (error) {
    console.error("Update Expense Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update expense",
    });
  }
};

// ✅ Delete Expense
export const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;

    const expense = await Expense.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!expense) {
      return res.status(404).json({ success: false, message: "Expense not found" });
    }

    res.status(200).json({
      success: true,
      message: "Expense deleted successfully",
    });
  } catch (error) {
    console.error("Delete Expense Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete expense",
    });
  }
};
