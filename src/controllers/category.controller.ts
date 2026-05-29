import { Request, Response } from "express";
import * as categoryService from "../services/category.service";

/**
 * @desc    Get all active categories sorted by display order
 * @route   GET /api/categories
 * @access  Public
 */
export const getCategories = async (_req: Request, res: Response): Promise<void> => {
  try {
    const categories = await categoryService.getCategories();
    res.status(200).json({ success: true, categories });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching categories";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Bulk-update displayOrder for a list of categories
 * @route   PATCH /api/categories/reorder
 * @access  Private/Admin
 */
export const reorderCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: "items must be a non-empty array" });
      return;
    }
    await categoryService.reorderCategories(items);
    res.status(200).json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error reordering categories";
    res.status(400).json({ success: false, message: msg });
  }
};
