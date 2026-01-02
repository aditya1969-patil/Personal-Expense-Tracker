import express from "express";
import { getMonthlySummary, getYearlySummary } from "../controllers/summaryController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

// Protected routes
router.get("/monthly", authenticate, getMonthlySummary);
router.get("/yearly", authenticate, getYearlySummary);

export default router;
