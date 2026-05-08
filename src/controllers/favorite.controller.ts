import { Request, Response } from "express";
import * as favoriteService from "../services/favorite.service";

/**
 * @desc    Get authenticated user's favorites
 * @route   GET /api/favorites
 * @access  Private
 */
export const getFavorites = async (req: Request, res: Response): Promise<void> => {
  try {
    const favorites = await favoriteService.getFavorites(req.user!.id);
    res.status(200).json({ success: true, favorites });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching favorites";
    res.status(500).json({ success: false, message: msg });
  }
};

/**
 * @desc    Add a product to favorites
 * @route   POST /api/favorites/:productId
 * @access  Private
 */
export const addFavorite = async (req: Request, res: Response): Promise<void> => {
  try {
    const favorites = await favoriteService.addFavorite(req.user!.id, req.params.productId as string);
    res.status(200).json({ success: true, favorites });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error adding favorite";
    const status = msg === "Product not found" ? 404 : 400;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Remove a product from favorites
 * @route   DELETE /api/favorites/:productId
 * @access  Private
 */
export const removeFavorite = async (req: Request, res: Response): Promise<void> => {
  try {
    const favorites = await favoriteService.removeFavorite(req.user!.id, req.params.productId as string);
    res.status(200).json({ success: true, favorites });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error removing favorite";
    res.status(500).json({ success: false, message: msg });
  }
};
