import { Request, Response } from "express";
import * as userService from "../services/user.service";

export const getSellers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const sellers = await userService.getSellers();
    res.status(200).json({ success: true, sellers });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching sellers";
    res.status(500).json({ success: false, message: msg });
  }
};

export const suspendUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await userService.toggleSuspend(req.params.id as string);
    res.status(200).json({ success: true, isActive: user.isActive });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error updating user";
    const status = msg === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};
