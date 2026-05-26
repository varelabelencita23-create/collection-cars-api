import { Types } from "mongoose";
import SellerRating from "../models/SellerRating.model";
import User, { VENDOR_ROLES } from "../models/User.model";

/**
 * Submits a rating for a seller and recalculates their average.
 * @throws If the seller doesn't exist, the rater is the seller themselves, or a duplicate rating is attempted
 */
export const createRating = async (
  sellerId: string,
  raterId: string,
  rating: number
) => {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Rating must be an integer between 1 and 5");
  }

  if (sellerId === raterId) {
    throw new Error("You cannot rate yourself");
  }

  const seller = await User.findOne({
    _id: sellerId,
    role: { $in: VENDOR_ROLES },
    isActive: true,
  });
  if (!seller) throw new Error("Seller not found");

  try {
    await SellerRating.create({ seller: sellerId, rater: raterId, rating });
  } catch (err: unknown) {
    if ((err as { code?: number }).code === 11000) {
      throw new Error("You have already rated this seller");
    }
    throw err;
  }

  // Recalculate from all existing ratings to avoid floating-point drift
  const [agg] = await SellerRating.aggregate([
    { $match: { seller: new Types.ObjectId(sellerId) } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  const avg: number = agg?.avg ?? 0;
  const count: number = agg?.count ?? 0;

  await User.findByIdAndUpdate(sellerId, {
    averageRating: Math.round(avg * 10) / 10,
    totalReviews: count,
  });

  return { averageRating: Math.round(avg * 10) / 10, totalReviews: count };
};

/**
 * Returns the rating summary for a seller.
 * @throws If the seller is not found or is inactive
 */
export const getSellerRating = async (sellerId: string) => {
  const seller = await User.findOne({
    _id: sellerId,
    role: { $in: VENDOR_ROLES },
    isActive: true,
  }).select("name averageRating totalReviews storeInfo");

  if (!seller) throw new Error("Seller not found");

  return {
    sellerId: seller._id,
    name: seller.name,
    storeName: seller.storeInfo?.storeName,
    averageRating: seller.averageRating,
    totalReviews: seller.totalReviews,
  };
};
