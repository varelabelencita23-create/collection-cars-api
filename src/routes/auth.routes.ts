import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/auth.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

const isDev = process.env.NODE_ENV !== "production";

// ─── Rate limiters ─────────────────────────────────────────────────────────────
// In dev mode limits are very high so testing is never blocked.

/** Strict limiter for login and OTP verification. */
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 500 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados intentos. Esperá 15 minutos e intentá de nuevo." },
});

/** Limiter for registration. */
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 500 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados intentos de registro. Esperá 1 hora." },
});

/** Resend limiter for email codes. */
const resendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 500 : 3,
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
