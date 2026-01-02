import express from "express";
import { addIncome, getIncomes, updateIncome, deleteIncome } from "../controllers/incomeController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", authenticate, addIncome);
router.get("/", authenticate, getIncomes);
router.put("/:id", authenticate, updateIncome);
router.delete("/:id", authenticate, deleteIncome);

export default router;