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
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.forgotPassword = exports.logout = exports.getMe = exports.googleAuth = exports.login = exports.register = void 0;
const authService = __importStar(require("../services/auth.service"));
/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res) => {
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
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Register failed";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.register = register;
/**
 * @desc    Login with email and password
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ success: false, message: "email and password are required" });
            return;
        }
        const result = await authService.login(email, password);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Login failed";
        res.status(401).json({ success: false, message: msg });
    }
};
exports.login = login;
/**
 * @desc    Authenticate with a Google ID token
 * @route   POST /api/auth/google
 * @access  Public
 */
const googleAuth = async (req, res) => {
    try {
        const { idToken } = req.body;
        if (!idToken) {
            res.status(400).json({ success: false, message: "Google ID token is required" });
            return;
        }
        const result = await authService.googleAuth(idToken);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Google auth failed";
        res.status(401).json({ success: false, message: msg });
    }
};
exports.googleAuth = googleAuth;
/**
 * @desc    Get the authenticated user's profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
    try {
        const user = await authService.getMe(req.user.id);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Not found";
        res.status(404).json({ success: false, message: msg });
    }
};
exports.getMe = getMe;
/**
 * @desc    Logout (JWT is stateless — client drops the token)
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = (_req, res) => {
    res.status(200).json({ success: true, message: "Logged out successfully" });
};
exports.logout = logout;
/**
 * @desc    Request a password-reset code (sent by email)
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            res.status(400).json({ success: false, message: "email is required" });
            return;
        }
        // Always resolves — never reveals if the email is registered
        await authService.forgotPassword(email);
        res.status(200).json({
            success: true,
            message: "If that email is registered, you will receive a code shortly.",
        });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Request failed";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.forgotPassword = forgotPassword;
/**
 * @desc    Reset password using the 6-digit code received by email
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res) => {
    try {
        const { email, code, newPassword } = req.body;
        if (!email || !code || !newPassword) {
            res.status(400).json({ success: false, message: "email, code and newPassword are required" });
            return;
        }
        await authService.resetPassword(email, code, newPassword);
        res.status(200).json({ success: true, message: "Password updated successfully" });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Reset failed";
        const status = msg === "Invalid or expired code" ? 400 : msg.includes("at least") ? 400 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.resetPassword = resetPassword;
//# sourceMappingURL=auth.controller.js.map