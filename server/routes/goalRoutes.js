import express from "express";
import {
  addGoal,
  getGoals,
  addSavingToGoal,
  deleteGoal,
  updateGoal,
} from "../controllers/goalController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/add", authenticate, addGoal);
router.get("/", authenticate, getGoals);
router.post("/add-saving", authenticate, addSavingToGoal);
router.put("/:id", authenticate, updateGoal);
router.delete("/:id", authenticate, deleteGoal);

export default router;
