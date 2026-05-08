import { Request, Response } from "express";
import * as storeService from "../services/store.service";

/**
 * @desc    Get the authenticated seller's store
 * @route   GET /api/store/me
 * @access  Private/Seller
 */
export const getMyStore = async (req: Request, res: Response): Promise<void> => {
  try {
    const store = await storeService.getMyStore(req.user!.id);
    res.status(200).json({ success: true, store });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching store";
    res.status(404).json({ success: false, message: msg });
  }
};

/**
 * @desc    Update the authenticated seller's store
 * @route   PUT /api/store/me
 * @access  Private/Seller
 */
export const updateMyStore = async (req: Request, res: Response): Promise<void> => {
  try {
    const bannerFile = req.file;
    const storeInfo = await storeService.updateMyStore(
      req.user!.id,
      req.body,
      bannerFile
    );
    res.status(200).json({ success: true, storeInfo });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error updating store";
    res.status(400).json({ success: false, message: msg });
  }
};
