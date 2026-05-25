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
exports.resetPassword = exports.verifyResetCode = exports.forgotPassword = exports.refreshSession = exports.logout = exports.getMe = exports.googleAuth = exports.login = exports.resendCode = exports.verifyEmail = exports.register = void 0;
const authService = __importStar(require("../services/auth.service"));
const register = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;
        if (!name || !email || !password) {
            res.status(400).json({ success: false, message: "name, email y password son requeridos." });
            return;
        }
        if (!phone) {
            res.status(400).json({ success: false, message: "El teléfono es requerido." });
            return;
        }
        if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
            res.status(400).json({ success: false, message: "El teléfono debe estar en formato E.164 (ej: +5491112345678)." });
            return;
        }
        if (password.length < 6) {
            res.status(400).json({ success: false, message: "La contraseña debe tener al menos 6 caracteres." });
            return;
        }
        const result = await authService.register(name, email, password, phone);
        res.status(201).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error al registrarse.";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.register = register;
const verifyEmail = async (req, res) => {
    try {
        const { email, code } = req.body;
        if (!email || !code) {
            res.status(400).json({ success: false, message: "email y code son requeridos." });
            return;
        }
        const result = await authService.verifyEmail(email, code);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Verificación fallida.";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.verifyEmail = verifyEmail;
const resendCode = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            res.status(400).json({ success: false, message: "email es requerido." });
            return;
        }
        const result = await authService.resendCode(email);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error al reenviar el código.";
        res.status(429).json({ success: false, message: msg });
    }
};
exports.resendCode = resendCode;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ success: false, message: "email y password son requeridos." });
            return;
        }
        const result = await authService.login(email, password);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Login fallido.";
        res.status(401).json({ success: false, message: msg });
    }
};
exports.login = login;
const googleAuth = async (req, res) => {
    try {
        const { idToken } = req.body;
        if (!idToken) {
            res.status(400).json({ success: false, message: "El token de Google es requerido." });
            return;
        }
        const result = await authService.googleAuth(idToken);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Google auth fallido.";
        res.status(401).json({ success: false, message: msg });
    }
};
exports.googleAuth = googleAuth;
const getMe = async (req, res) => {
    try {
        const user = await authService.getMe(req.user.id);
        res.status(200).json({ success: true, user });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "No encontrado.";
        res.status(404).json({ success: false, message: msg });
    }
};
exports.getMe = getMe;
const logout = async (req, res) => {
    try {
        const { refreshToken } = req.body;
        await authService.logout(refreshToken);
    }
    catch {
        // Intentionally swallowed — logout must always succeed from the client's perspective
    }
    res.status(200).json({ success: true, message: "Sesión cerrada correctamente." });
};
exports.logout = logout;
const refreshSession = async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            res.status(400).json({ success: false, message: "refreshToken es requerido." });
            return;
        }
        const result = await authService.refreshSession(refreshToken);
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Token refresh fallido.";
        res.status(401).json({ success: false, message: msg });
    }
};
exports.refreshSession = refreshSession;
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            res.status(400).json({ success: false, message: "email es requerido." });
            return;
        }
        await authService.forgotPassword(email);
        res.status(200).json({
            success: true,
            message: "Si ese email está registrado, recibirás un código en breve.",
        });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error en la solicitud.";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.forgotPassword = forgotPassword;
const verifyResetCode = async (req, res) => {
    try {
        const { email, code } = req.body;
        if (!email || !code) {
            res.status(400).json({ success: false, message: "email y code son requeridos." });
            return;
        }
        await authService.verifyResetCode(email, code);
        res.status(200).json({ success: true, message: "Código válido." });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Código inválido.";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.verifyResetCode = verifyResetCode;
const resetPassword = async (req, res) => {
    try {
        const { email, code, newPassword } = req.body;
        if (!email || !code || !newPassword) {
            res.status(400).json({ success: false, message: "email, code y newPassword son requeridos." });
            return;
        }
        await authService.resetPassword(email, code, newPassword);
        res.status(200).json({ success: true, message: "Contraseña actualizada correctamente." });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Reset fallido.";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.resetPassword = resetPassword;
//# sourceMappingURL=auth.controller.js.map