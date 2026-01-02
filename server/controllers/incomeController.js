import Income from "../models/Income.js";

export const addIncome = async (req, res) => {
  try {
    const { amount, description, transactionDate, category } = req.body;

    // Validation
    if (!amount || !transactionDate) {
      return res.status(400).json({
        success: false,
        message: "Amount and transaction date are required",
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than 0",
      });
    }

    const income = await Income.create({
      amount: parseFloat(amount),
      description: description || "No description",
      transactionDate: new Date(transactionDate),
      category: category || "General",
      userId: req.user.id,
      userEmail: req.user.email,
    });

    res.status(201).json({
      success: true,
      message: "Income added successfully",
      data: income,
    });
  } catch (error) {
    console.error("Add Income Error:", error);

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(", "),
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to add income",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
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
    res.status(500).json({
      success: false,
      message: "Failed to fetch incomes",
    });
  }
};

// ✅ Update Income
export const updateIncome = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, description, category, transactionDate } = req.body;

    const income = await Income.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      {
        amount: parseFloat(amount),
        description,
        category,
        transactionDate: new Date(transactionDate),
      },
      { new: true } // return updated document
    );

    if (!income) {
      return res.status(404).json({ success: false, message: "Income not found" });
    }

    res.status(200).json({
      success: true,
      message: "Income updated successfully",
      data: income,
    });
  } catch (error) {
    console.error("Update Income Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update income",
    });
  }
};

// ✅ Delete Income
export const deleteIncome = async (req, res) => {
  try {
    const { id } = req.params;

    const income = await Income.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!income) {
      return res.status(404).json({ success: false, message: "Income not found" });
    }

    res.status(200).json({
      success: true,
      message: "Income deleted successfully",
    });
  } catch (error) {
    console.error("Delete Income Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete income",
    });
  }
};
