import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/auth.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

const isDev = process.env.NODE_ENV !== "production";

// ─── Rate limiters ─────────────────────────────────────────────────────────────
// In dev mode limits are very high so testing is never blocked.
//
// Design rationale — two independent protection layers for login:
//
//  Layer 1 (IP-level, loginLimiter): coarse guard against scripted floods.
//    Threshold is intentionally generous (20/15 min) so normal users — including
//    those on shared mobile/NAT IPs — are never blocked by legitimate usage.
//    Logout → login, token expiry → re-login, and multi-device usage all fit
//    comfortably within this window.
//
//  Layer 2 (account-level, auth.service.ts): precise brute-force protection.
//    Tracks ONLY failed password attempts per user account in the DB.
//    Resets the counter on every successful login.
//    Works across IP changes (proxy/VPN rotation) because the lock lives on the
//    account, not the IP.

/**
 * Coarse IP-level guard for POST /login.
 * Primary brute-force protection is account-level (see auth.service.ts).
 * 20 requests / 15 min gives ample room for normal session flows without
 * ever blocking legitimate users.
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 500 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Demasiadas solicitudes desde tu red. Espera 15 minutos e intenta de nuevo.",
  },
});

/**
 * Strict limiter for OTP verification endpoints (verify-email, verify-reset-code,
 * reset-password). 10 attempts / 15 min is appropriate here because:
 *  - OTP codes expire after 15 min anyway
 *  - Service-level attempt counters (resetOtpAttempts) provide a second guard
 *  - Legitimate users only need 1–2 attempts per code
 */
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 500 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Demasiados intentos. Espera 15 minutos e intenta de nuevo.",
  },
});

/** Limiter for registration — 5 accounts per hour per IP is more than enough. */
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 500 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados intentos de registro. Espera 1 hora." },
});

/** Limiter for email code resend requests. */
const resendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 500 : 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados envíos de código. Espera 1 hora." },
});

// ─── Routes ────────────────────────────────────────────────────────────────────

router.post("/register", registerLimiter, authController.register);
router.post("/verify-email", otpLimiter, authController.verifyEmail);
router.post("/resend-code", resendLimiter, authController.resendCode);

router.post("/login", loginLimiter, authController.login);
router.post("/google", authController.googleAuth);

router.get("/me", authMiddleware, authController.getMe);
router.post("/logout", authController.logout);
router.post("/refresh", authController.refreshSession);

router.post("/forgot-password", resendLimiter, authController.forgotPassword);
router.post("/verify-reset-code", otpLimiter, authController.verifyResetCode);
router.post("/reset-password", otpLimiter, authController.resetPassword);

export default router;
