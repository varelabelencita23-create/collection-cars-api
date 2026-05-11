import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import User, { IUser } from "../models/User.model";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/** Returns "admin" if the email is listed in ADMIN_EMAILS, otherwise returns the stored role. */
const getEffectiveRole = (email: string, role: string): string => {
  const raw = process.env.ADMIN_EMAILS ?? "";
  const adminEmails = raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const isAdmin = adminEmails.includes(email.toLowerCase());
  console.log("[getEffectiveRole] email:", email);
  console.log("[getEffectiveRole] ADMIN_EMAILS raw:", raw);
  console.log("[getEffectiveRole] adminEmails array:", adminEmails);
  console.log("[getEffectiveRole] match:", isAdmin, "→ role:", isAdmin ? "admin" : role);
  return isAdmin ? "admin" : role;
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

/** Returns a safe subset of the user document, excluding sensitive fields. */
const sanitizeUser = (user: IUser) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: getEffectiveRole(user.email, user.role),
  sellerStatus: user.sellerStatus,
  avatar: user.avatar,
});

/**
 * Creates a new user account with a hashed password.
 * @throws If the email is already registered
 */
export const register = async (name: string, email: string, password: string) => {
  const existing = await User.findOne({ email });
  if (existing) throw new Error("Email already registered");

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashedPassword });

  return { token: generateToken(user), user: sanitizeUser(user) };
};

/**
 * Validates credentials and returns a JWT token.
 * @throws If credentials are invalid or the account is deactivated
 */
export const login = async (email: string, password: string) => {
  const user = await User.findOne({ email }).select("+password");
  if (!user || !user.password) throw new Error("Invalid credentials");

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new Error("Invalid credentials");
  if (!user.isActive) throw new Error("Account deactivated");

  return { token: generateToken(user), user: sanitizeUser(user) };
};

/**
 * Verifies a Google ID token and signs in or creates the linked account.
 * Links the Google ID to an existing email-based account if one is found.
 * @throws If the token is invalid or the account is deactivated
 */
export const googleAuth = async (idToken: string) => {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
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
  } else if (!user.googleId) {
    user.googleId = payload.sub;
    if (!user.avatar && payload.picture) user.avatar = payload.picture;
    await user.save();
  }

  if (!user.isActive) throw new Error("Account deactivated");

  return { token: generateToken(user), user: sanitizeUser(user) };
};

/**
 * Returns the full user document for the given ID.
 * @throws If the user does not exist
 */
export const getMe = async (userId: string) => {
  const user = await User.findById(userId).select("-password");
  if (!user) throw new Error("User not found");
  return user;
};
