"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.resetPassword = exports.forgotPassword = exports.googleAuth = exports.login = exports.register = exports.sanitizeUser = void 0;
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const google_auth_library_1 = require("google-auth-library");
const User_model_1 = __importDefault(require("../models/User.model"));
const email_1 = require("../config/email");
const RESET_CODE_TTL_MS = 15 * 60 * 1000; // 15 minutes
/** Hashes a reset code with SHA-256. The raw code travels by email; only the hash is stored. */
const hashResetCode = (code) => crypto_1.default.createHash("sha256").update(code).digest("hex");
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
 * Signs a JWT containing the user's id and role, valid for 7 days.
 * Role is overridden to "admin" if the email appears in ADMIN_EMAILS env var.
 * @throws If JWT_SECRET env var is not defined
 */
const generateToken = (user) => {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new Error("JWT_SECRET is not defined");
    return jsonwebtoken_1.default.sign({ id: user._id, role: getEffectiveRole(user.email, user.role) }, secret, { expiresIn: "7d" });
};
/**
 * Returns the full safe user shape for auth responses.
 * Matches what GET /api/auth/me returns so the frontend always
 * receives the same object structure regardless of which endpoint it calls.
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
});
exports.sanitizeUser = sanitizeUser;
/**
 * Creates a new user account with a hashed password.
 * @throws If the email is already registered
 */
const register = async (name, email, password, phone) => {
    const existing = await User_model_1.default.findOne({ email });
    if (existing)
        throw new Error("Email already registered");
    const hashedPassword = await bcryptjs_1.default.hash(password, 8);
    const user = await User_model_1.default.create({ name, email, password: hashedPassword, phone });
    return { token: generateToken(user), user: (0, exports.sanitizeUser)(user) };
};
exports.register = register;
/**
 * Validates credentials and returns a JWT token.
 * @throws If credentials are invalid or the account is deactivated
 */
const login = async (email, password) => {
    const user = await User_model_1.default.findOne({ email }).select("+password");
    if (!user || !user.password)
        throw new Error("Invalid credentials");
    // Check isActive before bcrypt.compare to short-circuit without the hash cost
    if (!user.isActive)
        throw new Error("Account deactivated");
    const valid = await bcryptjs_1.default.compare(password, user.password);
    if (!valid)
        throw new Error("Invalid credentials");
    return { token: generateToken(user), user: (0, exports.sanitizeUser)(user) };
};
exports.login = login;
/**
 * Verifies a Google ID token and signs in or creates the linked account.
 * Links the Google ID to an existing email-based account if one is found.
 * Accepts tokens from web, Android, and iOS OAuth clients (multi-audience).
 * Returns requiresPhone: true when the user has no phone number saved.
 * @throws If the token is invalid or the account is deactivated
 */
const googleAuth = async (idToken) => {
    // Accept tokens from web, Android, and iOS OAuth clients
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
        throw new Error("Invalid Google token");
    let user = await User_model_1.default.findOne({
        $or: [{ googleId: payload.sub }, { email: payload.email }],
    });
    if (!user) {
        user = await User_model_1.default.create({
            name: payload.name || payload.email,
            email: payload.email,
            googleId: payload.sub,
            avatar: payload.picture,
        });
    }
    else {
        let needsSave = false;
        if (!user.googleId) {
            user.googleId = payload.sub;
            needsSave = true;
        }
        if (!user.avatar && payload.picture) {
            user.avatar = payload.picture;
            needsSave = true;
        }
        if (needsSave)
            await user.save();
    }
    if (!user.isActive)
        throw new Error("Account deactivated");
    return {
        token: generateToken(user),
        user: (0, exports.sanitizeUser)(user),
        requiresPhone: !user.phone,
    };
};
exports.googleAuth = googleAuth;
/**
 * Generates a 6-digit reset code, stores its hash in the user document, and
 * sends the raw code by email. Always resolves without revealing whether the
 * address is registered (prevents user enumeration).
 */
const forgotPassword = async (email) => {
    const user = await User_model_1.default.findOne({ email: email.toLowerCase().trim() });
    // Silently return when the email is not found — same response as success
    if (!user || !user.isActive)
        return;
    // Google-only accounts have no password to reset
    if (!user.password && user.googleId)
        return;
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const hash = hashResetCode(code);
    const expires = new Date(Date.now() + RESET_CODE_TTL_MS);
    await User_model_1.default.findByIdAndUpdate(user._id, {
        resetPasswordToken: hash,
        resetPasswordExpires: expires,
    });
    await (0, email_1.sendPasswordResetEmail)(user.email, code);
};
exports.forgotPassword = forgotPassword;
/**
 * Validates the reset code and updates the user's password.
 * @throws If the code is invalid, expired, or the new password is too short
 */
const resetPassword = async (email, code, newPassword) => {
    if (newPassword.length < 6)
        throw new Error("Password must be at least 6 characters");
    const user = await User_model_1.default.findOne({ email: email.toLowerCase().trim() })
        .select("+resetPasswordToken +resetPasswordExpires");
    if (!user ||
        !user.resetPasswordToken ||
        !user.resetPasswordExpires) {
        throw new Error("Invalid or expired code");
    }
    if (user.resetPasswordExpires < new Date()) {
        throw new Error("Invalid or expired code");
    }
    const hash = hashResetCode(code.trim());
    if (hash !== user.resetPasswordToken) {
        throw new Error("Invalid or expired code");
    }
    const hashedPassword = await bcryptjs_1.default.hash(newPassword, 8);
    await User_model_1.default.findByIdAndUpdate(user._id, {
        password: hashedPassword,
        resetPasswordToken: undefined,
        resetPasswordExpires: undefined,
    });
};
exports.resetPassword = resetPassword;
/**
 * Returns the full user document for the given ID.
 * @throws If the user does not exist
 */
const getMe = async (userId) => {
    const user = await User_model_1.default.findById(userId).select("-password");
    if (!user)
        throw new Error("User not found");
    return (0, exports.sanitizeUser)(user);
};
exports.getMe = getMe;
//# sourceMappingURL=auth.service.js.map