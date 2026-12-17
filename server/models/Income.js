
import mongoose from "mongoose";

const incomeSchema = new mongoose.Schema({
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
  category: {
    type: String,
    default: "General",
    enum: ["Salary", "Bonus", "Freelance", "Investment", "Gift", "General"]
  },
  type: {
    type: String,
    default: "income"
  },
  // Offline-sync id from the client outbox; dedupes retries.
  clientId: { type: String, maxlength: 100 }
}, {
  timestamps: true
});

// Index for better query performance
incomeSchema.index({ userId: 1, transactionDate: -1 });
// One record per offline entry per user (sparse: online entries may omit it).
incomeSchema.index({ userId: 1, clientId: 1 }, { unique: true, sparse: true });

export default mongoose.model("Income", incomeSchema);
