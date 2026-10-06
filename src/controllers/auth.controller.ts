import { Request, Response } from "express";
import * as authService from "../services/auth.service";

export const register = async (req: Request, res: Response): Promise<void> => {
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
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al registrarse.";
    res.status(400).json({ success: false, message: msg });
  }
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      res.status(400).json({ success: false, message: "email y code son requeridos." });
      return;
    }
    const result = await authService.verifyEmail(email, code);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Verificación fallida.";
    res.status(400).json({ success: false, message: msg });
  }
};

export const resendCode = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ success: false, message: "email es requerido." });
      return;
    }
    const result = await authService.resendCode(email);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error al reenviar el código.";
    res.status(429).json({ success: false, message: msg });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: "email y password son requeridos." });
      return;
    }
    const result = await authService.login(email, password);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Login fallido.";
    res.status(401).json({ success: false, message: msg });
  }
};

export const googleAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      res.status(400).json({ success: false, message: "El token de Google es requerido." });
      return;
    }
    const result = await authService.googleAuth(idToken);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Google auth fallido.";
    res.status(401).json({ success: false, message: msg });
  }
};

export const getMe = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await authService.getMe(req.user!.id);
    res.status(200).json({ success: true, user });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "No encontrado.";
    res.status(404).json({ success: false, message: msg });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken } = req.body;
    await authService.logout(refreshToken as string | undefined);
  } catch {
    // Intentionally swallowed — logout must always succeed from the client's perspective
  }
  res.status(200).json({ success: true, message: "Sesión cerrada correctamente." });
};

export const refreshSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ success: false, message: "refreshToken es requerido." });
      return;
    }
    const result = await authService.refreshSession(refreshToken as string);
    res.status(200).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Token refresh fallido.";
    res.status(401).json({ success: false, message: msg });
  }
};

export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ success: false, message: "email es requerido." });
      return;
    }
    const result = await authService.forgotPassword(email as string);
    res.status(200).json({
      success: true,
      message: "Se generó una contraseña temporal. Usala para iniciar sesión.",
      ...result,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error en la solicitud.";
    res.status(msg.startsWith("No existe una cuenta") ? 404 : 400).json({ success: false, message: msg });
  }
};

export const verifyResetCode = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      res.status(400).json({ success: false, message: "email y code son requeridos." });
      return;
    }
    await authService.verifyResetCode(email as string, code as string);
    res.status(200).json({ success: true, message: "Código válido." });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Código inválido.";
    res.status(400).json({ success: false, message: msg });
  }
};

export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      res.status(400).json({ success: false, message: "email, code y newPassword son requeridos." });
      return;
    }
    await authService.resetPassword(email as string, code as string, newPassword as string);
    res.status(200).json({ success: true, message: "Contraseña actualizada correctamente." });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Reset fallido.";
    res.status(400).json({ success: false, message: msg });
  }
};
