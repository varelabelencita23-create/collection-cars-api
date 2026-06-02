import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/auth.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

const isDev = process.env.NODE_ENV !== "production";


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

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 500 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados intentos de registro. Espera 1 hora." },
});

const resendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 500 : 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Demasiados envíos de código. Espera 1 hora." },
});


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
