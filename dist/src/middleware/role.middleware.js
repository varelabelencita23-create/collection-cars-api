"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sellerOrAdminMiddleware = exports.roleMiddleware = void 0;
const User_model_1 = __importDefault(require("../models/User.model"));
/**
 * Returns a middleware that restricts access to users whose role is in allowedRoles.
 * Must run after authMiddleware (depends on req.user being set).
 * Responds 401 if req.user is missing, 403 if the role is not allowed.
 */
const roleMiddleware = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({ success: false, message: "Unauthorized" });
            }
            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({ success: false, message: "Forbidden" });
            }
            next();
        }
        catch (error) {
            return res.status(500).json({ success: false, message: "Role middleware error" });
        }
    };
};
exports.roleMiddleware = roleMiddleware;
/**
 * Allows admin (JWT role) or an approved+active seller (verified against DB).
 * DB lookup for sellers defends against stale JWT tokens issued before approval.
 * Admin bypass skips the DB lookup entirely.
 */
const sellerOrAdminMiddleware = async (req, res, next) => {
    try {
        console.log("[sellerOrAdminMiddleware] req.user:", req.user);
        if (!req.user) {
            console.log("[sellerOrAdminMiddleware] BLOCKED → no req.user");
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        console.log("[sellerOrAdminMiddleware] req.user.role:", req.user.role);
        console.log("[sellerOrAdminMiddleware] req.user.id:", req.user.id);
        if (req.user.role === "admin") {
            console.log("[sellerOrAdminMiddleware] JWT role=admin → pass");
            return next();
        }
        const user = await User_model_1.default.findById(req.user.id).select("role sellerStatus isActive");
        console.log("[sellerOrAdminMiddleware] DB user found:", !!user);
        if (user) {
            console.log("[sellerOrAdminMiddleware] DB role:", user.role);
            console.log("[sellerOrAdminMiddleware] DB sellerStatus:", user.sellerStatus);
            console.log("[sellerOrAdminMiddleware] DB isActive:", user.isActive);
        }
        if (!user) {
            console.log("[sellerOrAdminMiddleware] BLOCKED → user not found in DB");
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        if (user.role === "admin") {
            console.log("[sellerOrAdminMiddleware] DB role=admin → pass");
            return next();
        }
        if (user.role === "seller" && user.sellerStatus === "approved" && user.isActive) {
            console.log("[sellerOrAdminMiddleware] DB role=seller+approved+active → pass");
            return next();
        }
        console.log("[sellerOrAdminMiddleware] BLOCKED → conditions not met:", { role: user.role, sellerStatus: user.sellerStatus, isActive: user.isActive });
        return res.status(403).json({ success: false, message: "Forbidden" });
    }
    catch (error) {
        console.error("[sellerOrAdminMiddleware] ERROR:", error);
        return res.status(500).json({ success: false, message: "Role middleware error" });
    }
};
exports.sellerOrAdminMiddleware = sellerOrAdminMiddleware;
//# sourceMappingURL=role.middleware.js.map