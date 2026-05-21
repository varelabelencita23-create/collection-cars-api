import { Request, Response } from "express";
import * as ratingService from "../services/rating.service";

/**
 * @desc    Submit a rating for a seller
 * @route   POST /api/ratings
 * @access  Private (buyer, seller, admin)
 */
export const createRating = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sellerId, rating } = req.body;

    if (!sellerId || rating === undefined) {
      res.status(400).json({ success: false, message: "sellerId and rating are required" });
      return;
    }

    const result = await ratingService.createRating(
      sellerId as string,
      req.user!.id,
      Number(rating)
    );

    res.status(201).json({ success: true, ...result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error submitting rating";
    const status =
      msg === "Seller not found" ? 404
      : msg === "You have already rated this seller" ? 409
      : msg === "You cannot rate yourself" ? 400
      : msg === "Rating must be an integer between 1 and 5" ? 400
      : 500;
    res.status(status).json({ success: false, message: msg });
  }
};

/**
 * @desc    Get rating summary for a seller
 * @route   GET /api/ratings/seller/:id
 * @access  Public
 */
export const getSellerRating = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await ratingService.getSellerRating(req.params.id as string);
    res.status(200).json({ success: true, rating: result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Error fetching rating";
    const status = msg === "Seller not found" ? 404 : 500;
    res.status(status).json({ success: false, message: msg });
  }
};
