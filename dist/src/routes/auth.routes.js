"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const authController = __importStar(require("../controllers/auth.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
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
const loginLimiter = (0, express_rate_limit_1.default)({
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
const otpLimiter = (0, express_rate_limit_1.default)({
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
const registerLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 60 * 1000,
    max: isDev ? 500 : 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Demasiados intentos de registro. Espera 1 hora." },
});
/** Limiter for email code resend requests. */
const resendLimiter = (0, express_rate_limit_1.default)({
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
router.get("/me", auth_middleware_1.authMiddleware, authController.getMe);
router.post("/logout", authController.logout);
router.post("/refresh", authController.refreshSession);
router.post("/forgot-password", resendLimiter, authController.forgotPassword);
router.post("/verify-reset-code", otpLimiter, authController.verifyResetCode);
router.post("/reset-password", otpLimiter, authController.resetPassword);
exports.default = router;
//# sourceMappingURL=auth.routes.js.map