import { Request, Response, NextFunction } from "express";
import User from "../models/User.model";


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


export const sellerOrAdminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (req.user.role === "admin") return next();

    const user = await User.findById(req.user.id).select("role sellerStatus isActive");

    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (user.role === "admin") return next();

    if (user.role === "seller" && user.sellerStatus === "approved" && user.isActive) {
      return next();
    }

    return res.status(403).json({ success: false, message: "Forbidden" });
  } catch (error) {
    console.error("[sellerOrAdminMiddleware] ERROR:", error);
    return res.status(500).json({ success: false, message: "Role middleware error" });
  }
};
