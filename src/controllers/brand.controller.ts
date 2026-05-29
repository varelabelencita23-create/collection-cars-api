import { Request, Response } from "express";
import * as brandService from "../services/brand.service";
import { uploadToCloudinary } from "../config/cloudinary";

/**
 * @desc    Get all brands
 * @route   GET /api/brands
 * @access  Public
 */
export const getAllBrands = async (_req: Request, res: Response): Promise<void> => {
  try {
    const brands = await brandService.getAllBrands();
    res.status(200).json({ success: true, brands });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching brands";
    res.status(500).json({ success: false, message: msg });
  }
};

export const getBrandById = async (req: Request, res: Response): Promise<void> => {
  try {
    const brand = await brandService.getBrandById(req.params.id as string);
    res.status(200).json({ success: true, brand });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Brand not found";
    res.status(404).json({ success: false, message: msg });
  }
};

/**
 * @desc    Create a brand
 * @route   POST /api/brands
 * @access  Private/Admin
 */
export const createBrand = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, order } = req.body;
    if (!name) {
      res.status(400).json({ success: false, message: "Brand name is required" });
      return;
    }

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    let iconUrl: string | undefined;
    let promoImageUrl: string | undefined;

    if (files?.icon?.[0]) {
      iconUrl = await uploadToCloudinary(files.icon[0].buffer, "brands");
    }
    if (files?.promoImage?.[0]) {
      promoImageUrl = await uploadToCloudinary(files.promoImage[0].buffer, "brands");
    }

    const brand = await brandService.createBrand({
      name,
      iconUrl,
      promoImageUrl,
      order: order ? Number(order) : 0,
    });
    res.status(201).json({ success: true, brand });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error creating brand";
    res.status(400).json({ success: false, message: msg });
  }
};

/**
 * @desc    Update a brand by ID
 * @route   PUT /api/brands/:id
 * @access  Private/Admin
 */
export const updateBrand = async (req: Request, res: Response): Promise<void> => {
  try {
    const data: Record<string, unknown> = { ...req.body };

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    if (files?.icon?.[0]) {
      data.iconUrl = await uploadToCloudinary(files.icon[0].buffer, "brands");
    }
    if (files?.promoImage?.[0]) {
      data.promoImageUrl = await uploadToCloudinary(files.promoImage[0].buffer, "brands");
    }

    const brand = await brandService.updateBrand(req.params.id as string, data);
    res.status(200).json({ success: true, brand });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error updating brand";
    const status = msg === "Brand not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Bulk-update display order for a list of brands
 * @route   PATCH /api/brands/reorder
 * @access  Private/Admin
 */
export const reorderBrands = async (req: Request, res: Response): Promise<void> => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: "items must be a non-empty array" });
      return;
    }
    await brandService.reorderBrands(items);
    res.status(200).json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error reordering brands";
    res.status(400).json({ success: false, message: msg });
  }
};

/**
 * @desc    Delete a brand by ID
 * @route   DELETE /api/brands/:id
 * @access  Private/Admin
 */
export const deleteBrand = async (req: Request, res: Response): Promise<void> => {
  try {
    const brand = await brandService.deleteBrand(req.params.id as string);
    res.status(200).json({ success: true, brand });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error deleting brand";
    res.status(404).json({ success: false, message: msg });
  }
};
