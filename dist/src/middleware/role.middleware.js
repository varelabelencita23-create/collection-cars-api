"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roleMiddleware = void 0;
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
//# sourceMappingURL=role.middleware.js.map