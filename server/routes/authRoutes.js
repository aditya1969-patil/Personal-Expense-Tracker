import express from "express";

import { registerUser, loginUser, getMe, verifyEmail } from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", authenticate, getMe);
router.get("/verify/:token", verifyEmail);  // <-- added

export default router;