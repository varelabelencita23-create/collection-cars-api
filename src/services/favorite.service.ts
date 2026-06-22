import { Types } from "mongoose";
import User from "../models/User.model";
import Product from "../models/Product.model";

export const getFavorites = async (userId: string) => {
  const user = await User.findById(userId).populate({
    path: "favorites",
    match: { isActive: true, hidden: { $ne: true } },
    populate: [
      { path: "brand", select: "name iconUrl" },
      { path: "seller", select: "name storeInfo" },
    ],
  });
  return user?.favorites ?? [];
};

export const addFavorite = async (userId: string, productId: string) => {
  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    hidden: { $ne: true },
  });
  if (!product) throw new Error("Product not found");

  await User.findByIdAndUpdate(userId, {
    $addToSet: { favorites: new Types.ObjectId(productId) },
  });

  return getFavorites(userId);
};

export const removeFavorite = async (userId: string, productId: string) => {
  await User.findByIdAndUpdate(userId, {
    $pull: { favorites: new Types.ObjectId(productId) },
  });

  return getFavorites(userId);
};
