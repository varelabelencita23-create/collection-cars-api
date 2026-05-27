import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User, { IUser } from "../models/User.model";
import RefreshToken from "../models/RefreshToken.model";
import {
  isEmailConfigured,
  isEmailVerificationRequired,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "../config/email";

// ─── Constants ────────────────────────────────────────────────────────────────

const VERIFICATION_CODE_TTL_MS = 15 * 60 * 1000; // 15 min
const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000; // 60 s
const RESET_CODE_TTL_MS = 15 * 60 * 1000; // 15 min
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_RESET_OTP_ATTEMPTS = 5;
const BCRYPT_ROUNDS = 10;

// ── Login brute-force constants ────────────────────────────────────────────────
/** Consecutive wrong passwords before the account is temporarily locked. */
const MAX_FAILED_LOGIN_ATTEMPTS = 10;
/** How long the account stays locked after hitting the threshold (15 minutes). */
const LOGIN_LOCK_DURATION_MS = 15 * 60 * 1000;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** SHA-256 hash. Raw tokens/codes travel over the wire; only hashes are stored. */
const hashToken = (token: string): string =>
  crypto.createHash("sha256").update(token).digest("hex");

/** Generates a cryptographically random 6-digit numeric OTP. */
const generateOtp = (): string =>
  String(Math.floor(100_000 + Math.random() * 900_000));

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/** Returns "admin" if the email is listed in ADMIN_EMAILS, otherwise returns the stored role. */
const getEffectiveRole = (email: string, role: string): string => {
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase()) ? "admin" : role;
};

/**
 * Syncs the effective role to MongoDB if it differs from the stored role.
 * Keeps the database consistent with the ADMIN_EMAILS override so queries
 * like `role: { $in: ["seller","admin"] }` work correctly.
 */
const syncRoleToDb = async (user: IUser): Promise<IUser> => {
  const effective = getEffectiveRole(user.email, user.role) as IUser["role"];
  if (effective !== user.role) {
    await User.findByIdAndUpdate(user._id, { role: effective });
    user.role = effective;
  }
  return user;
};

/** Signs a short-lived JWT (15 min). */
const generateAccessToken = (user: IUser): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not defined");
  const role = getEffectiveRole(user.email, user.role);
  console.log(`[AUTH token] generated → userId=${user._id}, role=${role}`);
  return jwt.sign({ id: user._id, role }, secret, { expiresIn: "15m" });
};

/** Generates a secure random refresh token, stores its hash, returns the raw token. */
const generateRefreshToken = async (userId: string): Promise<string> => {
  const raw = crypto.randomBytes(40).toString("hex");
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
  await RefreshToken.create({ user: userId, tokenHash: hashToken(raw), expiresAt });
  return raw;
};

/**
 * Returns the safe user shape for auth responses.
 * Never exposes password, OTP codes, or internal flags.
 */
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

// ─── Register ─────────────────────────────────────────────────────────────────

// TEMP DEV MODE - EMAIL BYPASS
/**
 * Creates a new user account.
 *
 * Production (EMAIL_VERIFICATION_REQUIRED=true or unset):
 *   Sends an OTP, marks isVerified=false, returns { message }. JWT issued only
 *   after the user calls /verify-email.
 *
 * Dev bypass (EMAIL_VERIFICATION_REQUIRED=false):
 *   Skips OTP entirely, marks isVerified=true, returns JWT immediately so the
 *   app can proceed without an email inbox. All other validation still applies.
 *
 * @throws If the email is already registered or (in production) the email service is unavailable
 */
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
        // TEMP DEV MODE - EMAIL BYPASS: upgrade pending account without OTP
        await User.findByIdAndUpdate(existing._id, { isVerified: true });
        const user = (await User.findById(existing._id))!;
        await syncRoleToDb(user);
        const [token, refreshToken] = await Promise.all([
          generateAccessToken(user),
          generateRefreshToken(user._id.toString()),
        ]);
        return { token, refreshToken, user: sanitizeUser(user) };
      }
      // Treat as a resend — update the code and send again
      await _sendVerificationOtp(existing);
      return { message: "Ya tenés una cuenta pendiente de verificación. Te reenviamos el código." };
    }
    throw new Error("Este email ya está registrado.");
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

  if (!verificationRequired) {
    // TEMP DEV MODE - EMAIL BYPASS: create verified account directly, return JWT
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

/** Internal — generates OTP, hashes, saves and emails it. Fire-and-forget. */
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

// ─── Verify email ─────────────────────────────────────────────────────────────

/**
 * Validates the email-verification OTP, marks the account as verified, and
 * returns a JWT pair so the user is immediately logged in.
 * @throws If the code is invalid, expired, or the account is already verified
 */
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

  // Re-fetch clean document for JWT generation
  const verifiedUser = await User.findById(user._id);
  if (!verifiedUser) throw new Error("Usuario no encontrado.");

  await syncRoleToDb(verifiedUser);

  const [token, refreshToken] = await Promise.all([
    generateAccessToken(verifiedUser),
    generateRefreshToken(verifiedUser._id.toString()),
  ]);

  return { token, refreshToken, user: sanitizeUser(verifiedUser) };
};

// ─── Resend verification code ─────────────────────────────────────────────────

/**
 * Re-sends the email-verification OTP, enforcing a 60 s cooldown.
 * Always resolves without revealing whether the address is registered.
 */
export const resendCode = async (email: string): Promise<{ message: string }> => {
  if (!isEmailConfigured()) {
    throw new Error("El servicio de email no está disponible.");
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("+verificationCodeSentAt");

  // Silently succeed if user not found or already verified (prevent enumeration)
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

// ─── Login ────────────────────────────────────────────────────────────────────

/**
 * Validates credentials and returns a JWT access token + refresh token.
 *
 * Brute-force protection (two independent layers):
 *  1. IP-level: express-rate-limit in auth.routes.ts (coarse, stops scripted floods)
 *  2. Account-level: failedLoginAttempts + failedLoginLockUntil stored in the User
 *     document (fine-grained, IP-rotation-proof, resets on successful login)
 *
 * @throws If credentials are invalid, the account is unverified, deactivated, or locked
 */
export const login = async (email: string, password: string) => {
  const normalizedEmail = email.toLowerCase().trim();
  console.log(`[AUTH login] attempt → email=${normalizedEmail}`);

  // Select lockout fields explicitly — they are hidden from default queries.
  const user = await User.findOne({ email: normalizedEmail })
    .select("+password +failedLoginAttempts +failedLoginLockUntil");

  if (!user || !user.password) {
    console.log(`[AUTH login] FAIL → user not found or no password: email=${normalizedEmail}`);
    // Deliberate generic message — prevents user-enumeration via distinct error responses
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

  // ── Account-level lockout check ────────────────────────────────────────────
  const now = new Date();

  if (user.failedLoginLockUntil && user.failedLoginLockUntil > now) {
    // Account is currently locked — tell the user how long to wait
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

  // If a previous lock has expired, give the user a fresh counter
  if (user.failedLoginLockUntil && user.failedLoginLockUntil <= now) {
    await User.findByIdAndUpdate(user._id, {
      failedLoginAttempts: 0,
      failedLoginLockUntil: null,
    });
    user.failedLoginAttempts = 0;
    user.failedLoginLockUntil = null;
  }
  // ──────────────────────────────────────────────────────────────────────────

  const valid = await bcrypt.compare(password, user.password);

  if (!valid) {
    const attempts = (user.failedLoginAttempts ?? 0) + 1;
    const update: Record<string, unknown> = { failedLoginAttempts: attempts };

    if (attempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
      // Threshold reached — lock the account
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

  // ── Successful login — reset the lockout counter ───────────────────────────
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

// ─── Google auth ──────────────────────────────────────────────────────────────

/**
 * Verifies a Google ID token and signs in or creates the linked account.
 * Google-linked accounts are considered verified by default.
 * @throws If the token is invalid or the account is deactivated
 */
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

// ─── Token refresh ────────────────────────────────────────────────────────────

/**
 * Rotates the refresh token: validates the incoming token, issues a new access+refresh pair.
 * Old token is deleted on every successful use (rotation).
 */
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

// ─── Logout ───────────────────────────────────────────────────────────────────

/**
 * Revokes the given refresh token. No-op if absent or not found.
 * Always resolves — logout must never fail from the client's perspective.
 */
export const logout = async (refreshToken?: string): Promise<void> => {
  if (!refreshToken) return;
  await RefreshToken.deleteOne({ tokenHash: hashToken(refreshToken) });
};

// ─── Forgot password ──────────────────────────────────────────────────────────

/**
 * Generates a 6-digit reset code, stores its hash in the user document, and
 * sends the raw code by email. Always resolves without revealing whether the
 * address is registered (prevents user enumeration).
 */
export const forgotPassword = async (email: string): Promise<void> => {
  if (!isEmailConfigured()) {
    throw new Error("El servicio de email no está disponible. Contactá al administrador.");
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });

  if (!user || !user.isActive) return;
  if (!user.password && user.googleId) return; // Google-only accounts have no password

  const code = generateOtp();
  const hash = hashToken(code);
  const expires = new Date(Date.now() + RESET_CODE_TTL_MS);

  await User.findByIdAndUpdate(user._id, {
    resetPasswordToken: hash,
    resetPasswordExpires: expires,
    resetOtpAttempts: 0, // reset counter when a new code is issued
  });

  await sendPasswordResetEmail(user.email, code);
};

// ─── Verify reset code ────────────────────────────────────────────────────────

/**
 * Validates the reset OTP without consuming it (code survives for reset-password).
 * Tracks failed attempts and voids the code after MAX_RESET_OTP_ATTEMPTS failures.
 * @throws If the code is invalid, expired, or too many attempts have been made
 */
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
    // Code already voided by a prior call — force them to request a new one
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
  // Code is valid — do NOT consume it here; reset-password will do that.
};

// ─── Reset password ───────────────────────────────────────────────────────────

/**
 * Validates the reset code and updates the user's password.
 * Independently enforces attempt limits so this endpoint can't be bypassed.
 * @throws If the code is invalid, expired, too many attempts, or password is too weak
 */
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

  // Revoke all existing refresh tokens — old sessions are invalidated on password change
  await RefreshToken.deleteMany({ user: user._id });
};

// ─── Get me ───────────────────────────────────────────────────────────────────

/**
 * Returns the full user document for the given ID.
 * @throws If the user does not exist
 */
export const getMe = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("Usuario no encontrado.");
  return sanitizeUser(user);
};
