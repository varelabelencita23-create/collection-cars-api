import { Request, Response } from "express";
import * as promotionService from "../services/promotion.service";
import { PromotionType } from "../models/Promotion.model";

/**
 * @desc    Get all active promotions ordered by order field
 * @route   GET /api/promotions
 * @access  Public
 */
export const getPromotions = async (_req: Request, res: Response): Promise<void> => {
  try {
    const promotions = await promotionService.getPromotions();
    res.status(200).json({ success: true, promotions });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching promotions";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get ALL promotions (active + inactive) for admin management
 * @route   GET /api/promotions/admin/all
 * @access  Private/Admin
 */
export const getAdminPromotions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { type } = req.query;
    const promotions = await promotionService.getAllPromotions(
      typeof type === "string" ? type : undefined
    );
    res.status(200).json({ success: true, promotions });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching promotions";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Create a promotion (image upload to Cloudinary)
 * @route   POST /api/promotions
 * @access  Private/Admin
 */
export const createPromotion = async (req: Request, res: Response): Promise<void> => {
  try {
    const imageFile = req.file as Express.Multer.File | undefined;
    if (!imageFile) {
      res.status(400).json({ success: false, message: "Image file is required" });
      return;
    }

    const { type, order, linkedStoreId, isDefault } = req.body;
    if (!type) {
      res.status(400).json({ success: false, message: "type is required (offer | new_store)" });
      return;
    }

    const promotion = await promotionService.createPromotion(
      {
        type: type as PromotionType,
        order: order ? Number(order) : undefined,
        linkedStoreId,
        isDefault: isDefault === "true" || isDefault === true,
      },
      imageFile
    );
    res.status(201).json({ success: true, promotion });
  } catch (error: unknown) {
    console.error("[createPromotion]", error);
    const msg = error instanceof Error ? error.message : "Error creating promotion";
    const status = msg.startsWith("Maximum") ? 409 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Update a promotion's isActive and/or order
 * @route   PATCH /api/promotions/:id
 * @access  Private/Admin
 */
export const updatePromotion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { isActive, order, isDefault } = req.body;
    const promotion = await promotionService.updatePromotion(req.params.id as string, {
      isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      order: order !== undefined ? Number(order) : undefined,
      isDefault: isDefault !== undefined ? Boolean(isDefault) : undefined,
    });
    res.status(200).json({ success: true, promotion });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error updating promotion";
    const status = msg === "Promotion not found" ? 404 : msg.startsWith("Maximum") ? 409 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get active promotions linked to a specific store
 * @route   GET /api/promotions/store/:storeId
 * @access  Public
 */
export const getPromotionsByStore = async (req: Request, res: Response): Promise<void> => {
  try {
    const promotions = await promotionService.getPromotionsByStore(req.params.storeId as string);
    res.status(200).json({ success: true, promotions });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching store promotions";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Delete all promotions linked to a store (by storeId) and their Cloudinary images
 * @route   DELETE /api/promotions/store/:storeId
 * @access  Private/Admin
 */
export const deletePromotionsByStore = async (req: Request, res: Response): Promise<void> => {
  try {
    const deleted = await promotionService.deletePromotionsByStore(req.params.storeId as string);
    res.status(200).json({ success: true, message: `${deleted} promotion(s) deleted` });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error deleting store promotions";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Delete a promotion and its Cloudinary image
 * @route   DELETE /api/promotions/:id
 * @access  Private/Admin
 */
export const deletePromotion = async (req: Request, res: Response): Promise<void> => {
  try {
    await promotionService.deletePromotion(req.params.id as string);
    res.status(200).json({ success: true, message: "Promotion deleted" });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error deleting promotion";
    const status = msg === "Promotion not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};
