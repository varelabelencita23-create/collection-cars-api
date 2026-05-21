import { Request, Response } from "express";
import * as authService from "../services/auth.service";

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      res.status(400).json({ success: false, message: "name, email and password are required" });
      return;
    }
    if (!phone) {
      res.status(400).json({ success: false, message: "phone is required" });
      return;
    }
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
      res.status(400).json({ success: false, message: "phone must be in E.164 format (e.g. +5491112345678)" });
      return;
    }
    const result = await authService.register(name, email, password, phone);
    res.status(201).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Register failed";
    res.status(400).json({ success: false, message: msg });
  }
};

/**
 * @desc    Login with email and password
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: "email and password are required" });
      return;
    }
    const result = await authService.login(email, password);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Login failed";
    res.status(401).json({ success: false, message: msg });
  }
};

/**
 * @desc    Authenticate with a Google ID token
 * @route   POST /api/auth/google
 * @access  Public
 */
export const googleAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      res.status(400).json({ success: false, message: "Google ID token is required" });
      return;
    }
    const result = await authService.googleAuth(idToken);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Google auth failed";
    res.status(401).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get the authenticated user's profile
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await authService.getMe(req.user!.id);
    res.status(200).json({ success: true, user });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Not found";
    res.status(404).json({ success: false, message: msg });
  }
};

/**
 * @desc    Logout (JWT is stateless — client drops the token)
 * @route   POST /api/auth/logout
 * @access  Private
 */
export const logout = (_req: Request, res: Response): void => {
  res.status(200).json({ success: true, message: "Logged out successfully" });
};

/**
 * @desc    Request a password-reset code (sent by email)
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ success: false, message: "email is required" });
      return;
    }
    // Always resolves — never reveals if the email is registered
    await authService.forgotPassword(email as string);
    res.status(200).json({
      success: true,
      message: "If that email is registered, you will receive a code shortly.",
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Request failed";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Reset password using the 6-digit code received by email
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      res.status(400).json({ success: false, message: "email, code and newPassword are required" });
      return;
    }
    await authService.resetPassword(email as string, code as string, newPassword as string);
    res.status(200).json({ success: true, message: "Password updated successfully" });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Reset failed";
    const status = msg === "Invalid or expired code" ? 400 : msg.includes("at least") ? 400 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};
