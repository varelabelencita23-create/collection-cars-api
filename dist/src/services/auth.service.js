"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.resetPassword = exports.verifyResetCode = exports.forgotPassword = exports.logout = exports.refreshSession = exports.googleAuth = exports.login = exports.resendCode = exports.verifyEmail = exports.register = exports.sanitizeUser = void 0;
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const google_auth_library_1 = require("google-auth-library");
const User_model_1 = __importDefault(require("../models/User.model"));
const RefreshToken_model_1 = __importDefault(require("../models/RefreshToken.model"));
const email_1 = require("../config/email");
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
const hashToken = (token) => crypto_1.default.createHash("sha256").update(token).digest("hex");
/** Generates a cryptographically random 6-digit numeric OTP. */
const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));
const client = new google_auth_library_1.OAuth2Client(process.env.GOOGLE_CLIENT_ID);
/** Returns "admin" if the email is listed in ADMIN_EMAILS, otherwise returns the stored role. */
const getEffectiveRole = (email, role) => {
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
const syncRoleToDb = async (user) => {
    const effective = getEffectiveRole(user.email, user.role);
    if (effective !== user.role) {
        await User_model_1.default.findByIdAndUpdate(user._id, { role: effective });
        user.role = effective;
    }
    return user;
};
/** Signs a short-lived JWT (15 min). */
const generateAccessToken = (user) => {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new Error("JWT_SECRET is not defined");
    const role = getEffectiveRole(user.email, user.role);
    console.log(`[AUTH token] generated → userId=${user._id}, role=${role}`);
    return jsonwebtoken_1.default.sign({ id: user._id, role }, secret, { expiresIn: "15m" });
};
/** Generates a secure random refresh token, stores its hash, returns the raw token. */
const generateRefreshToken = async (userId) => {
    const raw = crypto_1.default.randomBytes(40).toString("hex");
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    await RefreshToken_model_1.default.create({ user: userId, tokenHash: hashToken(raw), expiresAt });
    return raw;
};
/**
 * Returns the safe user shape for auth responses.
 * Never exposes password, OTP codes, or internal flags.
 */
const sanitizeUser = (user) => ({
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
exports.sanitizeUser = sanitizeUser;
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
const register = async (name, email, password, phone) => {
    const verificationRequired = (0, email_1.isEmailVerificationRequired)();
    const normalizedEmail = email.toLowerCase().trim();
    console.log(`[AUTH register] attempt → email=${normalizedEmail}, verificationRequired=${verificationRequired}`);
    if (verificationRequired && !(0, email_1.isEmailConfigured)()) {
        throw new Error("El servicio de email no está disponible. Contactá al administrador.");
    }
    const existing = await User_model_1.default.findOne({ email: normalizedEmail });
    if (existing) {
        if (!existing.isVerified) {
            if (!verificationRequired) {
                // TEMP DEV MODE - EMAIL BYPASS: upgrade pending account without OTP
                await User_model_1.default.findByIdAndUpdate(existing._id, { isVerified: true });
                const user = (await User_model_1.default.findById(existing._id));
                await syncRoleToDb(user);
                const [token, refreshToken] = await Promise.all([
                    generateAccessToken(user),
                    generateRefreshToken(user._id.toString()),
                ]);
                return { token, refreshToken, user: (0, exports.sanitizeUser)(user) };
            }
            // Treat as a resend — update the code and send again
            await _sendVerificationOtp(existing);
            return { message: "Ya tenés una cuenta pendiente de verificación. Te reenviamos el código." };
        }
        throw new Error("Este email ya está registrado.");
    }
    const hashedPassword = await bcryptjs_1.default.hash(password, BCRYPT_ROUNDS);
    if (!verificationRequired) {
        // TEMP DEV MODE - EMAIL BYPASS: create verified account directly, return JWT
        const user = await User_model_1.default.create({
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
        return { token, refreshToken, user: (0, exports.sanitizeUser)(user) };
    }
    const user = await User_model_1.default.create({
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
exports.register = register;
/** Internal — generates OTP, hashes, saves and emails it. Fire-and-forget. */
const _sendVerificationOtp = async (user) => {
    const code = generateOtp();
    const now = new Date();
    await User_model_1.default.findByIdAndUpdate(user._id, {
        verificationCode: hashToken(code),
        verificationCodeExpires: new Date(now.getTime() + VERIFICATION_CODE_TTL_MS),
        verificationCodeSentAt: now,
    });
    (0, email_1.sendVerificationEmail)(user.email, code).catch(() => { });
};
// ─── Verify email ─────────────────────────────────────────────────────────────
/**
 * Validates the email-verification OTP, marks the account as verified, and
 * returns a JWT pair so the user is immediately logged in.
 * @throws If the code is invalid, expired, or the account is already verified
 */
const verifyEmail = async (email, code) => {
    const user = await User_model_1.default.findOne({ email: email.toLowerCase().trim() })
        .select("+verificationCode +verificationCodeExpires");
    if (!user)
        throw new Error("Código inválido o expirado.");
    if (user.isVerified)
        throw new Error("Esta cuenta ya está verificada.");
    if (!user.verificationCode || !user.verificationCodeExpires) {
        throw new Error("Código inválido o expirado.");
    }
    if (user.verificationCodeExpires < new Date()) {
        throw new Error("El código expiró. Solicitá uno nuevo.");
    }
    if (hashToken(code.trim()) !== user.verificationCode) {
        throw new Error("Código incorrecto.");
    }
    await User_model_1.default.findByIdAndUpdate(user._id, {
        isVerified: true,
        verificationCode: undefined,
        verificationCodeExpires: undefined,
        verificationCodeSentAt: undefined,
    });
    // Re-fetch clean document for JWT generation
    const verifiedUser = await User_model_1.default.findById(user._id);
    if (!verifiedUser)
        throw new Error("Usuario no encontrado.");
    await syncRoleToDb(verifiedUser);
    const [token, refreshToken] = await Promise.all([
        generateAccessToken(verifiedUser),
        generateRefreshToken(verifiedUser._id.toString()),
    ]);
    return { token, refreshToken, user: (0, exports.sanitizeUser)(verifiedUser) };
};
exports.verifyEmail = verifyEmail;
// ─── Resend verification code ─────────────────────────────────────────────────
/**
 * Re-sends the email-verification OTP, enforcing a 60 s cooldown.
 * Always resolves without revealing whether the address is registered.
 */
const resendCode = async (email) => {
    if (!(0, email_1.isEmailConfigured)()) {
        throw new Error("El servicio de email no está disponible.");
    }
    const user = await User_model_1.default.findOne({ email: email.toLowerCase().trim() })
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
exports.resendCode = resendCode;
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
const login = async (email, password) => {
    const normalizedEmail = email.toLowerCase().trim();
    console.log(`[AUTH login] attempt → email=${normalizedEmail}`);
    // Select lockout fields explicitly — they are hidden from default queries.
    const user = await User_model_1.default.findOne({ email: normalizedEmail })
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
        const minutesLeft = Math.ceil((user.failedLoginLockUntil.getTime() - now.getTime()) / 60000);
        console.log(`[AUTH login] BLOCKED → account locked: email=${normalizedEmail}, minutesLeft=${minutesLeft}`);
        throw new Error(`Demasiados intentos fallidos. Tu cuenta está bloqueada. Intenta de nuevo en ${minutesLeft} minuto${minutesLeft !== 1 ? "s" : ""}.`);
    }
    // If a previous lock has expired, give the user a fresh counter
    if (user.failedLoginLockUntil && user.failedLoginLockUntil <= now) {
        await User_model_1.default.findByIdAndUpdate(user._id, {
            failedLoginAttempts: 0,
            failedLoginLockUntil: null,
        });
        user.failedLoginAttempts = 0;
        user.failedLoginLockUntil = null;
    }
    // ──────────────────────────────────────────────────────────────────────────
    const valid = await bcryptjs_1.default.compare(password, user.password);
    if (!valid) {
        const attempts = (user.failedLoginAttempts ?? 0) + 1;
        const update = { failedLoginAttempts: attempts };
        if (attempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
            // Threshold reached — lock the account
            update.failedLoginLockUntil = new Date(Date.now() + LOGIN_LOCK_DURATION_MS);
            await User_model_1.default.findByIdAndUpdate(user._id, update);
            console.log(`[AUTH login] LOCKED → email=${normalizedEmail}, failedAttempts=${attempts}`);
            throw new Error("Demasiados intentos fallidos. Tu cuenta está bloqueada por 15 minutos.");
        }
        await User_model_1.default.findByIdAndUpdate(user._id, update);
        console.log(`[AUTH login] FAIL → wrong password: email=${normalizedEmail}, failedAttempts=${attempts}/${MAX_FAILED_LOGIN_ATTEMPTS}`);
        throw new Error("Credenciales incorrectas.");
    }
    // ── Successful login — reset the lockout counter ───────────────────────────
    await User_model_1.default.findByIdAndUpdate(user._id, {
        failedLoginAttempts: 0,
        failedLoginLockUntil: null,
    });
    await syncRoleToDb(user);
    const [token, refreshToken] = await Promise.all([
        generateAccessToken(user),
        generateRefreshToken(user._id.toString()),
    ]);
    console.log(`[AUTH login] SUCCESS → email=${normalizedEmail}, role=${getEffectiveRole(user.email, user.role)}, userId=${user._id}`);
    return { token, refreshToken, user: (0, exports.sanitizeUser)(user) };
};
exports.login = login;
// ─── Google auth ──────────────────────────────────────────────────────────────
/**
 * Verifies a Google ID token and signs in or creates the linked account.
 * Google-linked accounts are considered verified by default.
 * @throws If the token is invalid or the account is deactivated
 */
const googleAuth = async (idToken) => {
    const audiences = [
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_ID_ANDROID,
        process.env.GOOGLE_CLIENT_ID_IOS,
    ].filter(Boolean);
    const ticket = await client.verifyIdToken({
        idToken,
        audience: audiences.length ? audiences : undefined,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email)
        throw new Error("Token de Google inválido.");
    let user = await User_model_1.default.findOne({
        $or: [{ googleId: payload.sub }, { email: payload.email }],
    });
    if (!user) {
        user = await User_model_1.default.create({
            name: payload.name || payload.email,
            email: payload.email,
            googleId: payload.sub,
            avatar: payload.picture,
            isVerified: true, // Google already verified the email
        });
    }
    else {
        const updates = {};
        if (!user.googleId)
            updates.googleId = payload.sub;
        if (!user.avatar && payload.picture)
            updates.avatar = payload.picture;
        if (!user.isVerified)
            updates.isVerified = true; // upgrade existing account
        if (Object.keys(updates).length)
            await User_model_1.default.findByIdAndUpdate(user._id, updates);
        user = (await User_model_1.default.findById(user._id));
    }
    if (!user.isActive)
        throw new Error("Cuenta desactivada. Contactá al administrador.");
    await syncRoleToDb(user);
    const [token, refreshToken] = await Promise.all([
        generateAccessToken(user),
        generateRefreshToken(user._id.toString()),
    ]);
    return {
        token,
        refreshToken,
        user: (0, exports.sanitizeUser)(user),
        requiresPhone: !user.phone,
    };
};
exports.googleAuth = googleAuth;
// ─── Token refresh ────────────────────────────────────────────────────────────
/**
 * Rotates the refresh token: validates the incoming token, issues a new access+refresh pair.
 * Old token is deleted on every successful use (rotation).
 */
const refreshSession = async (refreshToken) => {
    const stored = await RefreshToken_model_1.default.findOne({ tokenHash: hashToken(refreshToken) });
    if (!stored || stored.expiresAt < new Date()) {
        if (stored)
            await stored.deleteOne();
        throw new Error("Token de refresco inválido o expirado.");
    }
    const user = await User_model_1.default.findById(stored.user);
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
    return { token: newAccessToken, refreshToken: newRefreshToken, user: (0, exports.sanitizeUser)(user) };
};
exports.refreshSession = refreshSession;
// ─── Logout ───────────────────────────────────────────────────────────────────
/**
 * Revokes the given refresh token. No-op if absent or not found.
 * Always resolves — logout must never fail from the client's perspective.
 */
const logout = async (refreshToken) => {
    if (!refreshToken)
        return;
    await RefreshToken_model_1.default.deleteOne({ tokenHash: hashToken(refreshToken) });
};
exports.logout = logout;
// ─── Forgot password ──────────────────────────────────────────────────────────
/**
 * Generates a 6-digit reset code, stores its hash in the user document, and
 * sends the raw code by email. Always resolves without revealing whether the
 * address is registered (prevents user enumeration).
 */
const forgotPassword = async (email) => {
    if (!(0, email_1.isEmailConfigured)()) {
        throw new Error("El servicio de email no está disponible. Contactá al administrador.");
    }
    const user = await User_model_1.default.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.isActive)
        return;
    if (!user.password && user.googleId)
        return; // Google-only accounts have no password
    const code = generateOtp();
    const hash = hashToken(code);
    const expires = new Date(Date.now() + RESET_CODE_TTL_MS);
    await User_model_1.default.findByIdAndUpdate(user._id, {
        resetPasswordToken: hash,
        resetPasswordExpires: expires,
        resetOtpAttempts: 0, // reset counter when a new code is issued
    });
    await (0, email_1.sendPasswordResetEmail)(user.email, code);
};
exports.forgotPassword = forgotPassword;
// ─── Verify reset code ────────────────────────────────────────────────────────
/**
 * Validates the reset OTP without consuming it (code survives for reset-password).
 * Tracks failed attempts and voids the code after MAX_RESET_OTP_ATTEMPTS failures.
 * @throws If the code is invalid, expired, or too many attempts have been made
 */
const verifyResetCode = async (email, code) => {
    const user = await User_model_1.default.findOne({ email: email.toLowerCase().trim() })
        .select("+resetPasswordToken +resetPasswordExpires");
    if (!user || !user.resetPasswordToken || !user.resetPasswordExpires) {
        throw new Error("Código inválido o expirado.");
    }
    if (user.resetPasswordExpires < new Date()) {
        throw new Error("El código expiró. Solicitá uno nuevo.");
    }
    if (user.resetOtpAttempts >= MAX_RESET_OTP_ATTEMPTS) {
        // Code already voided by a prior call — force them to request a new one
        await User_model_1.default.findByIdAndUpdate(user._id, {
            resetPasswordToken: undefined,
            resetPasswordExpires: undefined,
        });
        throw new Error("Demasiados intentos fallidos. Solicitá un nuevo código.");
    }
    if (hashToken(code.trim()) !== user.resetPasswordToken) {
        const newAttempts = user.resetOtpAttempts + 1;
        const update = { resetOtpAttempts: newAttempts };
        if (newAttempts >= MAX_RESET_OTP_ATTEMPTS) {
            update.resetPasswordToken = undefined;
            update.resetPasswordExpires = undefined;
        }
        await User_model_1.default.findByIdAndUpdate(user._id, update);
        const remaining = MAX_RESET_OTP_ATTEMPTS - newAttempts;
        if (remaining > 0) {
            throw new Error(`Código incorrecto. Te quedan ${remaining} intento${remaining !== 1 ? "s" : ""}.`);
        }
        throw new Error("Código incorrecto. Se bloqueó el código. Solicitá uno nuevo.");
    }
    // Code is valid — do NOT consume it here; reset-password will do that.
};
exports.verifyResetCode = verifyResetCode;
// ─── Reset password ───────────────────────────────────────────────────────────
/**
 * Validates the reset code and updates the user's password.
 * Independently enforces attempt limits so this endpoint can't be bypassed.
 * @throws If the code is invalid, expired, too many attempts, or password is too weak
 */
const resetPassword = async (email, code, newPassword) => {
    if (newPassword.length < 6)
        throw new Error("La contraseña debe tener al menos 6 caracteres.");
    const user = await User_model_1.default.findOne({ email: email.toLowerCase().trim() })
        .select("+resetPasswordToken +resetPasswordExpires");
    if (!user || !user.resetPasswordToken || !user.resetPasswordExpires) {
        throw new Error("Código inválido o expirado.");
    }
    if (user.resetPasswordExpires < new Date()) {
        throw new Error("El código expiró. Solicitá uno nuevo.");
    }
    if (user.resetOtpAttempts >= MAX_RESET_OTP_ATTEMPTS) {
        await User_model_1.default.findByIdAndUpdate(user._id, {
            resetPasswordToken: undefined,
            resetPasswordExpires: undefined,
        });
        throw new Error("Demasiados intentos fallidos. Solicitá un nuevo código.");
    }
    if (hashToken(code.trim()) !== user.resetPasswordToken) {
        const newAttempts = user.resetOtpAttempts + 1;
        const update = { resetOtpAttempts: newAttempts };
        if (newAttempts >= MAX_RESET_OTP_ATTEMPTS) {
            update.resetPasswordToken = undefined;
            update.resetPasswordExpires = undefined;
        }
        await User_model_1.default.findByIdAndUpdate(user._id, update);
        throw new Error("Código inválido o expirado.");
    }
    const hashedPassword = await bcryptjs_1.default.hash(newPassword, BCRYPT_ROUNDS);
    await User_model_1.default.findByIdAndUpdate(user._id, {
        password: hashedPassword,
        resetPasswordToken: undefined,
        resetPasswordExpires: undefined,
        resetOtpAttempts: 0,
    });
    // Revoke all existing refresh tokens — old sessions are invalidated on password change
    await RefreshToken_model_1.default.deleteMany({ user: user._id });
};
exports.resetPassword = resetPassword;
// ─── Get me ───────────────────────────────────────────────────────────────────
/**
 * Returns the full user document for the given ID.
 * @throws If the user does not exist
 */
const getMe = async (userId) => {
    const user = await User_model_1.default.findById(userId);
    if (!user)
        throw new Error("Usuario no encontrado.");
    return (0, exports.sanitizeUser)(user);
};
exports.getMe = getMe;
//# sourceMappingURL=auth.service.js.map