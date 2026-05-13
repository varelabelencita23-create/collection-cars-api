import { Request, Response, NextFunction } from "express";

/**
 * Returns a middleware that restricts access to users whose role is in allowedRoles.
 * Must run after authMiddleware (depends on req.user being set).
 * Responds 401 if req.user is missing, 403 if the role is not allowed.
 */
export const roleMiddleware = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }

      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: "Forbidden" });
      }

      next();
    } catch (error) {
      return res.status(500).json({ success: false, message: "Role middleware error" });
    }
  };
};
