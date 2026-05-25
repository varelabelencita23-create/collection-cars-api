import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/auth.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

// ─── Rate limiters ─────────────────────────────────────────────────────────────

/** Strict limiter for login and OTP verification — 5 attempts per 15 min. */
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados intentos. Esperá 15 minutos e intentá de nuevo." },
});

/** Loose limiter for registration — 5 per hour. */
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados intentos de registro. Esperá 1 hora." },
});

/** Resend limiter — 3 sends per hour (email-verification resend + forgot-password). */
const resendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados envíos de código. Esperá 1 hora." },
});

// ─── Routes ────────────────────────────────────────────────────────────────────

router.post("/register", registerLimiter, authController.register);
router.post("/verify-email", strictLimiter, authController.verifyEmail);
router.post("/resend-code", resendLimiter, authController.resendCode);

router.post("/login", strictLimiter, authController.login);
router.post("/google", authController.googleAuth);

router.get("/me", authMiddleware, authController.getMe);
router.post("/logout", authController.logout);
router.post("/refresh", authController.refreshSession);

router.post("/forgot-password", resendLimiter, authController.forgotPassword);
router.post("/verify-reset-code", strictLimiter, authController.verifyResetCode);
router.post("/reset-password", strictLimiter, authController.resetPassword);

export default router;
