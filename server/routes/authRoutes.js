import express from "express";
import {
  registerUser, loginUser, googleLogin, getMe, verifyEmail,
  resendVerification, forgotPassword, resetPassword,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

const router = express.Router();
const HOUR = 60 * 60 * 1000;

router.post("/register", createRateLimiter({ windowMs: HOUR, max: 5, message: "Too many registration attempts. Please try again later." }), registerUser);
router.post("/login", createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, message: "Too many login attempts. Please try again after 15 minutes." }), loginUser);
router.post("/google", createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, message: "Too many Google sign-in attempts. Please try again after 15 minutes." }), googleLogin);
router.post("/resend-verification", createRateLimiter({ windowMs: HOUR, max: 3, message: "Too many resend requests. Please try again later." }), resendVerification);
router.post("/forgot-password", createRateLimiter({ windowMs: HOUR, max: 3, message: "Too many reset requests. Please try again later." }), forgotPassword);
router.post("/reset-password/:token", createRateLimiter({ windowMs: HOUR, max: 10, message: "Too many reset attempts. Please try again later." }), resetPassword);
router.get("/me", authenticate, getMe);
router.get("/verify/:token", verifyEmail);

export default router;
