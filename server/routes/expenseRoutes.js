import express from "express";
import { addExpense, deleteExpense, getExpenses, updateExpense } from "../controllers/expenseController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", authenticate, addExpense);
router.get("/", authenticate, getExpenses);
router.put("/:id", authenticate, updateExpense);
router.delete("/:id", authenticate, deleteExpense);

export default router;