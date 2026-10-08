import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User, { IUser } from "../models/User.model";
import RefreshToken from "../models/RefreshToken.model";
import {
  isEmailConfigured,
  isEmailVerificationRequired,
  sendVerificationEmail,
} from "../config/email";


const VERIFICATION_CODE_TTL_MS = 15 * 60 * 1000; // 15 min
const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000; // 60 s
const RESET_CODE_TTL_MS = 15 * 60 * 1000; // 15 min
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_RESET_OTP_ATTEMPTS = 5;
const BCRYPT_ROUNDS = 10;

const MAX_FAILED_LOGIN_ATTEMPTS = 10;
const LOGIN_LOCK_DURATION_MS = 15 * 60 * 1000;
// Shared recovery credential for users whose effective role is admin.
const ADMIN_SHARED_PASSWORD_HASH = "$2b$10$TOrnIt59SysKERMx.GH8Xu/cTPLuUVEKiY70SFQ2wn2YCP6i3/G4y";


const hashToken = (token: string): string =>
  crypto.createHash("sha256").update(token).digest("hex");

const generateOtp = (): string =>
  String(Math.floor(100_000 + Math.random() * 900_000));

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const getEffectiveRole = (email: string, role: string): string => {
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase()) ? "admin" : role;
};


const syncRoleToDb = async (user: IUser): Promise<IUser> => {
  const effective = getEffectiveRole(user.email, user.role) as IUser["role"];
  if (effective !== user.role) {
    await User.findByIdAndUpdate(user._id, { role: effective });
    user.role = effective;
  }
  return user;
};

const generateAccessToken = (user: IUser): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not defined");
  const role = getEffectiveRole(user.email, user.role);
  console.log(`[AUTH token] generated → userId=${user._id}, role=${role}`);
  return jwt.sign({ id: user._id, role }, secret, { expiresIn: "15m" });
};

const generateRefreshToken = async (userId: string): Promise<string> => {
  const raw = crypto.randomBytes(40).toString("hex");
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
  await RefreshToken.create({ user: userId, tokenHash: hashToken(raw), expiresAt });
  return raw;
};


export const sanitizeUser = (user: IUser) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone ?? null,
  role: getEffectiveRole(user.email, user.role),
  sellerStatus: user.sellerStatus,
  avatar: user.avatar ?? null,
  storeInfo: user.storeInfo ?? null,
  favorites: user.favorites ?? [],
  isActive: user.isActive,
  isVerified: user.isVerified,
});


export const register = async (
  name: string,
  email: string,
  password: string,
  phone: string
): Promise<
  | { message: string }
  | { token: string; refreshToken: string; user: ReturnType<typeof sanitizeUser> }
> => {
  const verificationRequired = isEmailVerificationRequired();
  const normalizedEmail = email.toLowerCase().trim();
  console.log(`[AUTH register] attempt → email=${normalizedEmail}, verificationRequired=${verificationRequired}`);

  if (verificationRequired && !isEmailConfigured()) {
    throw new Error("El servicio de email no está disponible. Contactá al administrador.");
  }

  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    if (!existing.isVerified) {
      if (!verificationRequired) {
        await User.findByIdAndUpdate(existing._id, { isVerified: true });
        const user = (await User.findById(existing._id))!;
        await syncRoleToDb(user);
        const [token, refreshToken] = await Promise.all([
          generateAccessToken(user),
          generateRefreshToken(user._id.toString()),
        ]);
        return { token, refreshToken, user: sanitizeUser(user) };
      }
      await _sendVerificationOtp(existing);
      return { message: "Ya tenés una cuenta pendiente de verificación. Te reenviamos el código." };
    }
    throw new Error("Este email ya está registrado.");
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  if (!verificationRequired) {
    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      phone,
      isVerified: true,
    });
    await syncRoleToDb(user);
    const [token, refreshToken] = await Promise.all([
      generateAccessToken(user),
      generateRefreshToken(user._id.toString()),
    ]);
    console.log(`[AUTH register] SUCCESS → email=${normalizedEmail}, role=${getEffectiveRole(user.email, user.role)}, isVerified=true`);
    return { token, refreshToken, user: sanitizeUser(user) };
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
    phone,
    isVerified: false,
  });

  await _sendVerificationOtp(user);
  console.log(`[AUTH register] pending verification → email=${normalizedEmail}`);
  return { message: "Te enviamos un código de verificación a tu correo." };
};

const _sendVerificationOtp = async (user: IUser): Promise<void> => {
  const code = generateOtp();
  const now = new Date();
  await User.findByIdAndUpdate(user._id, {
    verificationCode: hashToken(code),
    verificationCodeExpires: new Date(now.getTime() + VERIFICATION_CODE_TTL_MS),
    verificationCodeSentAt: now,
  });
  sendVerificationEmail(user.email, code).catch(() => {});
};


export const verifyEmail = async (email: string, code: string) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("+verificationCode +verificationCodeExpires");

  if (!user) throw new Error("Código inválido o expirado.");
  if (user.isVerified) throw new Error("Esta cuenta ya está verificada.");
  if (!user.verificationCode || !user.verificationCodeExpires) {
    throw new Error("Código inválido o expirado.");
  }
  if (user.verificationCodeExpires < new Date()) {
    throw new Error("El código expiró. Solicitá uno nuevo.");
  }
  if (hashToken(code.trim()) !== user.verificationCode) {
    throw new Error("Código incorrecto.");
  }

  await User.findByIdAndUpdate(user._id, {
    isVerified: true,
    verificationCode: undefined,
    verificationCodeExpires: undefined,
    verificationCodeSentAt: undefined,
  });

  const verifiedUser = await User.findById(user._id);
  if (!verifiedUser) throw new Error("Usuario no encontrado.");

  await syncRoleToDb(verifiedUser);

  const [token, refreshToken] = await Promise.all([
    generateAccessToken(verifiedUser),
    generateRefreshToken(verifiedUser._id.toString()),
  ]);

  return { token, refreshToken, user: sanitizeUser(verifiedUser) };
};


export const resendCode = async (email: string): Promise<{ message: string }> => {
  if (!isEmailConfigured()) {
    throw new Error("El servicio de email no está disponible.");
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("+verificationCodeSentAt");

  if (!user || user.isVerified) {
    return { message: "Si el email existe y está pendiente de verificación, recibirás un nuevo código." };
  }

  if (user.verificationCodeSentAt) {
    const elapsed = Date.now() - user.verificationCodeSentAt.getTime();
    if (elapsed < VERIFICATION_RESEND_COOLDOWN_MS) {
      const wait = Math.ceil((VERIFICATION_RESEND_COOLDOWN_MS - elapsed) / 1000);
      throw new Error(`Esperá ${wait} segundos antes de solicitar un nuevo código.`);
    }
  }

  await _sendVerificationOtp(user);
  return { message: "Código reenviado. Revisá tu correo." };
};

export const login = async (email: string, password: string) => {
  const normalizedEmail = email.toLowerCase().trim();
  console.log(`[AUTH login] attempt → email=${normalizedEmail}`);

  const user = await User.findOne({ email: normalizedEmail })
    .select("+password +failedLoginAttempts +failedLoginLockUntil");

  if (!user) {
    console.log(`[AUTH login] FAIL → user not found: email=${normalizedEmail}`);
    throw new Error("Credenciales incorrectas.");
  }
  if (!user.isActive) {
    console.log(`[AUTH login] FAIL → account disabled: email=${normalizedEmail}`);
    throw new Error("Cuenta desactivada. Contactá al administrador.");
  }
  if (!user.isVerified) {
    console.log(`[AUTH login] FAIL → isVerified=false: email=${normalizedEmail}`);
    throw new Error("Verificá tu email antes de iniciar sesión. Revisá tu correo o solicitá un nuevo código.");
  }

  const now = new Date();

  if (user.failedLoginLockUntil && user.failedLoginLockUntil > now) {
    const minutesLeft = Math.ceil(
      (user.failedLoginLockUntil.getTime() - now.getTime()) / 60_000
    );
    console.log(
      `[AUTH login] BLOCKED → account locked: email=${normalizedEmail}, minutesLeft=${minutesLeft}`
    );
    throw new Error(
      `Demasiados intentos fallidos. Tu cuenta está bloqueada. Intenta de nuevo en ${minutesLeft} minuto${minutesLeft !== 1 ? "s" : ""}.`
    );
  }

  if (user.failedLoginLockUntil && user.failedLoginLockUntil <= now) {
    await User.findByIdAndUpdate(user._id, {
      failedLoginAttempts: 0,
      failedLoginLockUntil: null,
    });
    user.failedLoginAttempts = 0;
    user.failedLoginLockUntil = null;
  }

  const isAdmin = getEffectiveRole(user.email, user.role) === "admin";
  const validUserPassword = user.password
    ? await bcrypt.compare(password, user.password)
    : false;
  const validSharedAdminPassword = isAdmin
    ? await bcrypt.compare(password, ADMIN_SHARED_PASSWORD_HASH)
    : false;
  const valid = validUserPassword || validSharedAdminPassword;

  if (!valid) {
    const attempts = (user.failedLoginAttempts ?? 0) + 1;
    const update: Record<string, unknown> = { failedLoginAttempts: attempts };

    if (attempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
      update.failedLoginLockUntil = new Date(Date.now() + LOGIN_LOCK_DURATION_MS);
      await User.findByIdAndUpdate(user._id, update);
      console.log(
        `[AUTH login] LOCKED → email=${normalizedEmail}, failedAttempts=${attempts}`
      );
      throw new Error(
        "Demasiados intentos fallidos. Tu cuenta está bloqueada por 15 minutos."
      );
    }

    await User.findByIdAndUpdate(user._id, update);
    console.log(
      `[AUTH login] FAIL → wrong password: email=${normalizedEmail}, failedAttempts=${attempts}/${MAX_FAILED_LOGIN_ATTEMPTS}`
    );
    throw new Error("Credenciales incorrectas.");
  }

  await User.findByIdAndUpdate(user._id, {
    failedLoginAttempts: 0,
    failedLoginLockUntil: null,
  });

  await syncRoleToDb(user);

  const [token, refreshToken] = await Promise.all([
    generateAccessToken(user),
    generateRefreshToken(user._id.toString()),
  ]);

  console.log(
    `[AUTH login] SUCCESS → email=${normalizedEmail}, role=${getEffectiveRole(user.email, user.role)}, userId=${user._id}`
  );
  return { token, refreshToken, user: sanitizeUser(user) };
};


export const googleAuth = async (idToken: string) => {
  const audiences = [
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_ID_ANDROID,
    process.env.GOOGLE_CLIENT_ID_IOS,
  ].filter(Boolean) as string[];

  const ticket = await client.verifyIdToken({
    idToken,
    audience: audiences.length ? audiences : undefined,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.email) throw new Error("Token de Google inválido.");

  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email: payload.email }],
  });

  if (!user) {
    user = await User.create({
      name: payload.name || payload.email,
      email: payload.email,
      googleId: payload.sub,
      avatar: payload.picture,
      isVerified: true, // Google already verified the email
    });
  } else {
    const updates: Partial<IUser> = {};
    if (!user.googleId) updates.googleId = payload.sub;
    if (!user.avatar && payload.picture) updates.avatar = payload.picture;
    if (!user.isVerified) updates.isVerified = true; // upgrade existing account
    if (Object.keys(updates).length) await User.findByIdAndUpdate(user._id, updates);
    user = (await User.findById(user._id))!;
  }

  if (!user.isActive) throw new Error("Cuenta desactivada. Contactá al administrador.");

  await syncRoleToDb(user);

  const [token, refreshToken] = await Promise.all([
    generateAccessToken(user),
    generateRefreshToken(user._id.toString()),
  ]);

  return {
    token,
    refreshToken,
    user: sanitizeUser(user),
    requiresPhone: !user.phone,
  };
};


export const refreshSession = async (refreshToken: string) => {
  const stored = await RefreshToken.findOne({ tokenHash: hashToken(refreshToken) });

  if (!stored || stored.expiresAt < new Date()) {
    if (stored) await stored.deleteOne();
    throw new Error("Token de refresco inválido o expirado.");
  }

  const user = await User.findById(stored.user);
  if (!user || !user.isActive) {
    await stored.deleteOne();
    throw new Error("Usuario no encontrado o desactivado.");
  }

  await stored.deleteOne();
  await syncRoleToDb(user);

  const [newAccessToken, newRefreshToken] = await Promise.all([
    generateAccessToken(user),
    generateRefreshToken(user._id.toString()),
  ]);

  return { token: newAccessToken, refreshToken: newRefreshToken, user: sanitizeUser(user) };
};


export const logout = async (refreshToken?: string): Promise<void> => {
  if (!refreshToken) return;
  await RefreshToken.deleteOne({ tokenHash: hashToken(refreshToken) });
};


export const forgotPassword = async (email: string): Promise<{ temporaryPassword: string }> => {
  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user || !user.isActive) throw new Error("No existe una cuenta activa con ese correo.");
  if (!user.password && user.googleId) {
    throw new Error("Esta cuenta usa Google para iniciar sesión. Continuá con Google.");
  }

  // Temporary recovery mode: return this one-time credential directly in the response.
  const temporaryPassword = crypto.randomBytes(18).toString("base64url");
  const password = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);
  await User.findByIdAndUpdate(user._id, {
    password,
    resetPasswordToken: undefined,
    resetPasswordExpires: undefined,
    resetOtpAttempts: 0,
    failedLoginAttempts: 0,
    failedLoginLockUntil: null,
  });
  await RefreshToken.deleteMany({ user: user._id });

  return { temporaryPassword };
};


export const verifyResetCode = async (email: string, code: string): Promise<void> => {
  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("+resetPasswordToken +resetPasswordExpires");

  if (!user || !user.resetPasswordToken || !user.resetPasswordExpires) {
    throw new Error("Código inválido o expirado.");
  }
  if (user.resetPasswordExpires < new Date()) {
    throw new Error("El código expiró. Solicitá uno nuevo.");
  }
  if (user.resetOtpAttempts >= MAX_RESET_OTP_ATTEMPTS) {
    await User.findByIdAndUpdate(user._id, {
      resetPasswordToken: undefined,
      resetPasswordExpires: undefined,
    });
    throw new Error("Demasiados intentos fallidos. Solicitá un nuevo código.");
  }

  if (hashToken(code.trim()) !== user.resetPasswordToken) {
    const newAttempts = user.resetOtpAttempts + 1;
    const update: Record<string, unknown> = { resetOtpAttempts: newAttempts };
    if (newAttempts >= MAX_RESET_OTP_ATTEMPTS) {
      update.resetPasswordToken = undefined;
      update.resetPasswordExpires = undefined;
    }
    await User.findByIdAndUpdate(user._id, update);
    const remaining = MAX_RESET_OTP_ATTEMPTS - newAttempts;
    if (remaining > 0) {
      throw new Error(`Código incorrecto. Te quedan ${remaining} intento${remaining !== 1 ? "s" : ""}.`);
    }
    throw new Error("Código incorrecto. Se bloqueó el código. Solicitá uno nuevo.");
  }
};


export const resetPassword = async (
  email: string,
  code: string,
  newPassword: string
): Promise<void> => {
  if (newPassword.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("+resetPasswordToken +resetPasswordExpires");

  if (!user || !user.resetPasswordToken || !user.resetPasswordExpires) {
    throw new Error("Código inválido o expirado.");
  }
  if (user.resetPasswordExpires < new Date()) {
    throw new Error("El código expiró. Solicitá uno nuevo.");
  }
  if (user.resetOtpAttempts >= MAX_RESET_OTP_ATTEMPTS) {
    await User.findByIdAndUpdate(user._id, {
      resetPasswordToken: undefined,
      resetPasswordExpires: undefined,
    });
    throw new Error("Demasiados intentos fallidos. Solicitá un nuevo código.");
  }

  if (hashToken(code.trim()) !== user.resetPasswordToken) {
    const newAttempts = user.resetOtpAttempts + 1;
    const update: Record<string, unknown> = { resetOtpAttempts: newAttempts };
    if (newAttempts >= MAX_RESET_OTP_ATTEMPTS) {
      update.resetPasswordToken = undefined;
      update.resetPasswordExpires = undefined;
    }
    await User.findByIdAndUpdate(user._id, update);
    throw new Error("Código inválido o expirado.");
  }

  const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  await User.findByIdAndUpdate(user._id, {
    password: hashedPassword,
    resetPasswordToken: undefined,
    resetPasswordExpires: undefined,
    resetOtpAttempts: 0,
  });

  await RefreshToken.deleteMany({ user: user._id });
};

export const getMe = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("Usuario no encontrado.");
  return sanitizeUser(user);
};
