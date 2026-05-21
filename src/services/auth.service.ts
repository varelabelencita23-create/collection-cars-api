import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User, { IUser } from "../models/User.model";
import { sendPasswordResetEmail } from "../config/email";

const RESET_CODE_TTL_MS = 15 * 60 * 1000; // 15 minutes

/** Hashes a reset code with SHA-256. The raw code travels by email; only the hash is stored. */
const hashResetCode = (code: string): string =>
  crypto.createHash("sha256").update(code).digest("hex");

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
 * Signs a JWT containing the user's id and role, valid for 7 days.
 * Role is overridden to "admin" if the email appears in ADMIN_EMAILS env var.
 * @throws If JWT_SECRET env var is not defined
 */
const generateToken = (user: IUser): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not defined");
  return jwt.sign(
    { id: user._id, role: getEffectiveRole(user.email, user.role) },
    secret,
    { expiresIn: "7d" }
  );
};

/**
 * Returns the full safe user shape for auth responses.
 * Matches what GET /api/auth/me returns so the frontend always
 * receives the same object structure regardless of which endpoint it calls.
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
});

/**
 * Creates a new user account with a hashed password.
 * @throws If the email is already registered
 */
export const register = async (name: string, email: string, password: string, phone: string) => {
  const existing = await User.findOne({ email });
  if (existing) throw new Error("Email already registered");

  const hashedPassword = await bcrypt.hash(password, 8);
  const user = await User.create({ name, email, password: hashedPassword, phone });

  return { token: generateToken(user), user: sanitizeUser(user) };
};

/**
 * Validates credentials and returns a JWT token.
 * @throws If credentials are invalid or the account is deactivated
 */
export const login = async (email: string, password: string) => {
  const user = await User.findOne({ email }).select("+password");
  if (!user || !user.password) throw new Error("Invalid credentials");
  // Check isActive before bcrypt.compare to short-circuit without the hash cost
  if (!user.isActive) throw new Error("Account deactivated");

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new Error("Invalid credentials");

  return { token: generateToken(user), user: sanitizeUser(user) };
};

/**
 * Verifies a Google ID token and signs in or creates the linked account.
 * Links the Google ID to an existing email-based account if one is found.
 * Accepts tokens from web, Android, and iOS OAuth clients (multi-audience).
 * Returns requiresPhone: true when the user has no phone number saved.
 * @throws If the token is invalid or the account is deactivated
 */
export const googleAuth = async (idToken: string) => {
  // Accept tokens from web, Android, and iOS OAuth clients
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
  if (!payload || !payload.email) throw new Error("Invalid Google token");

  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email: payload.email }],
  });

  if (!user) {
    user = await User.create({
      name: payload.name || payload.email,
      email: payload.email,
      googleId: payload.sub,
      avatar: payload.picture,
    });
  } else {
    let needsSave = false;
    if (!user.googleId) { user.googleId = payload.sub; needsSave = true; }
    if (!user.avatar && payload.picture) { user.avatar = payload.picture; needsSave = true; }
    if (needsSave) await user.save();
  }

  if (!user.isActive) throw new Error("Account deactivated");

  return {
    token: generateToken(user),
    user: sanitizeUser(user),
    requiresPhone: !user.phone,
  };
};

/**
 * Generates a 6-digit reset code, stores its hash in the user document, and
 * sends the raw code by email. Always resolves without revealing whether the
 * address is registered (prevents user enumeration).
 */
export const forgotPassword = async (email: string): Promise<void> => {
  const user = await User.findOne({ email: email.toLowerCase().trim() });

  // Silently return when the email is not found — same response as success
  if (!user || !user.isActive) return;

  // Google-only accounts have no password to reset
  if (!user.password && user.googleId) return;

  const code = String(Math.floor(100_000 + Math.random() * 900_000));
  const hash = hashResetCode(code);
  const expires = new Date(Date.now() + RESET_CODE_TTL_MS);

  await User.findByIdAndUpdate(user._id, {
    resetPasswordToken: hash,
    resetPasswordExpires: expires,
  });

  await sendPasswordResetEmail(user.email, code);
};

/**
 * Validates the reset code and updates the user's password.
 * @throws If the code is invalid, expired, or the new password is too short
 */
export const resetPassword = async (
  email: string,
  code: string,
  newPassword: string
): Promise<void> => {
  if (newPassword.length < 6) throw new Error("Password must be at least 6 characters");

  const user = await User.findOne({ email: email.toLowerCase().trim() })
    .select("+resetPasswordToken +resetPasswordExpires");

  if (
    !user ||
    !user.resetPasswordToken ||
    !user.resetPasswordExpires
  ) {
    throw new Error("Invalid or expired code");
  }

  if (user.resetPasswordExpires < new Date()) {
    throw new Error("Invalid or expired code");
  }

  const hash = hashResetCode(code.trim());
  if (hash !== user.resetPasswordToken) {
    throw new Error("Invalid or expired code");
  }

  const hashedPassword = await bcrypt.hash(newPassword, 8);

  await User.findByIdAndUpdate(user._id, {
    password: hashedPassword,
    resetPasswordToken: undefined,
    resetPasswordExpires: undefined,
  });
};

/**
 * Returns the full user document for the given ID.
 * @throws If the user does not exist
 */
export const getMe = async (userId: string) => {
  const user = await User.findById(userId).select("-password");
  if (!user) throw new Error("User not found");
  return sanitizeUser(user);
};
