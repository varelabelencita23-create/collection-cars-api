import { Request, Response } from "express";
import * as storeService from "../services/store.service";

/**
 * @desc    List all active stores
 * @route   GET /api/stores
 * @access  Public
 */
export const getAllStores = async (_req: Request, res: Response): Promise<void> => {
  try {
    const stores = await storeService.getAllStores();
    res.status(200).json({ success: true, stores });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching stores";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get store profile and active products by seller id
 * @route   GET /api/stores/:id
 * @access  Public
 */
export const getStoreById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { store, products } = await storeService.getStoreById(req.params.id as string);
    res.status(200).json({ success: true, store, products });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching store";
    res.status(404).json({ success: false, message: msg });
  }
};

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
