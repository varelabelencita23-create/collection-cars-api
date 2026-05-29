import { Request, Response } from "express";
import * as userService from "../services/user.service";

/**
 * @desc    Update the authenticated user's name and/or avatar
 * @route   PUT /api/users/me
 * @access  Private
 */
export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const avatarFile = req.file as Express.Multer.File | undefined;
    const updateData: { name?: string; phone?: string; email?: string; whatsappNumber?: string; removeAvatar?: boolean } = {};
    if (req.body.name !== undefined) updateData.name = req.body.name;
    if (req.body.phone !== undefined) updateData.phone = req.body.phone;
    if (req.body.email !== undefined) updateData.email = req.body.email;
    if (req.body.whatsappNumber !== undefined) updateData.whatsappNumber = req.body.whatsappNumber;
    if (req.body.removeAvatar === "true") updateData.removeAvatar = true;

    const user = await userService.updateProfile(req.user!.id, updateData, avatarFile);
    res.status(200).json({ success: true, user });
  } catch (error: unknown) {
    if ((error as { code?: number }).code === 11000) {
      res.status(409).json({ success: false, message: "Email already in use" });
      return;
    }
    const msg = error instanceof Error ? error.message : "Error updating profile";
    const status = msg === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Update a user's own profile by ID (PATCH /api/users/:id)
 * @access  Private â€” only the owner or an admin may update
 */
export const updateProfileById = async (req: Request, res: Response): Promise<void> => {
  try {
    if (req.user!.id !== req.params.id && req.user!.role !== "admin") {
      res.status(403).json({ success: false, message: "Forbidden" });
      return;
    }
    const avatarFile = req.file as Express.Multer.File | undefined;
    const updateData: { name?: string; phone?: string; email?: string; whatsappNumber?: string; removeAvatar?: boolean } = {};
    if (req.body.name !== undefined) updateData.name = req.body.name;
    if (req.body.phone !== undefined) updateData.phone = req.body.phone;
    if (req.body.email !== undefined) updateData.email = req.body.email;
    if (req.body.whatsappNumber !== undefined) updateData.whatsappNumber = req.body.whatsappNumber;
    if (req.body.removeAvatar === "true") updateData.removeAvatar = true;

    const user = await userService.updateProfile(req.params.id as string, updateData, avatarFile);
    res.status(200).json({ success: true, user });
  } catch (error: unknown) {
    if ((error as { code?: number }).code === 11000) {
      res.status(409).json({ success: false, message: "Email already in use" });
      return;
    }
    const msg = error instanceof Error ? error.message : "Error updating profile";
    const status = msg === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

export const getSellers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const sellers = await userService.getSellers();
    res.status(200).json({ success: true, sellers });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching sellers";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getAdmins = async (_req: Request, res: Response): Promise<void> => {
  try {
    const admins = await userService.getAdmins();
    res.status(200).json({ success: true, admins });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching admins";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get total count of registered buyers (admin only)
 * @route   GET /api/users/buyers
 * @access  Private/Admin
 */
export const getBuyers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const total = await userService.getBuyerCount();
    res.status(200).json({ success: true, total });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching buyer count";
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

/**
 * @desc    Pause a seller (sets sellerStatus to "paused" and isActive to false)
 * @route   PATCH /api/users/:id/pause
 * @access  Private/Admin
 */
export const pauseSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await userService.pauseSeller(req.params.id as string);
    res.status(200).json({ success: true, user });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error pausing seller";
    const status = msg === "User not found" ? 404 : msg === "User is not a seller" ? 400 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Reactivate a paused seller (restores sellerStatus to "approved" and isActive to true)
 * @route   PATCH /api/users/:id/reactivate
 * @access  Private/Admin
 */
export const reactivateSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await userService.reactivateSeller(req.params.id as string);
    res.status(200).json({ success: true, user });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error reactivating seller";
    const status = msg === "User not found" ? 404 : msg === "Seller is not paused" ? 400 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Soft-delete a user (sets isActive to false, pauses seller if applicable)
 * @route   DELETE /api/users/:id
 * @access  Private/Admin
 */
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await userService.deleteUser(req.params.id as string);
    res.status(200).json({ success: true, user });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error deleting user";
    const status = msg === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Degrade a seller back to buyer (clears seller role, status, and store info)
 * @route   DELETE /api/users/:id/seller
 * @access  Private/Admin
 */
export const degradeSeller = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await userService.degradeSeller(req.params.id as string);
    res.status(200).json({ success: true, user });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error degrading seller";
    const status = msg === "User not found" ? 404 : msg === "User is not a seller" ? 400 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

