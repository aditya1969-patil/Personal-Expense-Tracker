// import mongoose from "mongoose";

// const expenseSchema = new mongoose.Schema({
//   amount: Number,
//   description: String,
//   category: String,
//   transactionDate: String,
//   userId: String,
//   userEmail: String,
//   type: { type: String, default: "expense" },
// }, { timestamps: true });

// export default mongoose.model("Expense", expenseSchema);

import mongoose from "mongoose";

const expenseSchema = new mongoose.Schema({
  amount: { 
    type: Number, 
    required: [true, "Amount is required"],
    min: [0, "Amount cannot be negative"]
  },
  description: { 
    type: String, 
    default: "No description",
    maxlength: [200, "Description cannot exceed 200 characters"]
  },
  category: { 
    type: String, 
    required: [true, "Category is required"],
    enum: [
      "Food", "Travel", "Shopping", "Bills", 
      "Entertainment", "Healthcare", "Education", 
      "Transportation", "Utilities", "Other"
    ]
  },
  customCategory: {
    type: String,
    maxlength: [50, "Custom category cannot exceed 50 characters"]
  },
  transactionDate: { 
    type: Date, 
    required: [true, "Transaction date is required"] 
  },
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  },
  userEmail: { 
    type: String, 
    required: true 
  },
  type: { 
    type: String, 
    default: "expense" 
  }
}, { 
  timestamps: true 
});

// Virtual for getting the final category
expenseSchema.virtual("finalCategory").get(function() {
  return this.category === "Other" ? this.customCategory : this.category;
});

// Index for better query performance
expenseSchema.index({ userId: 1, transactionDate: -1 });

export default mongoose.model("Expense", expenseSchema);