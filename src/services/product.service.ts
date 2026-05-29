import { Types } from "mongoose";
import Product, { ProductCategory } from "../models/Product.model";
import Brand from "../models/Brand.model";
import User, { VENDOR_ROLES } from "../models/User.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";
import { getOthersBrandId } from "./brand.service";

/**
 * Validates that the given brand ID exists and is active.
 * Falls back to the "Otros" system brand if the brand is missing or inactive.
 */
const resolveValidBrandId = async (brandId: string): Promise<string> => {
  const brand = await Brand.findById(brandId).select("_id isActive");
  if (brand && brand.isActive) return brandId;
  return getOthersBrandId();
};

/**
 * Returns a paginated list of active products sorted by seller rating (desc), then by date.
 * @param filters.brand - Filter by brand ObjectId
 * @param filters.seller - Filter by seller ObjectId
 * @param filters.search - Case-insensitive partial match on title
 * @param filters.model - Exact match on model field
 * @param filters.minRating - Only include products from sellers with at least this average rating
 * @param filters.page - Page number (default 1)
 * @param filters.limit - Results per page (default 12)
 */
export const getProducts = async (filters: {
  brand?: string;
  seller?: string;
  search?: string;
  model?: string;
  category?: string;
  minRating?: number;
  page?: number;
  limit?: number;
}) => {
  const { brand, seller, search, model, category, minRating, page = 1, limit = 20 } = filters;
  const query: Record<string, unknown> = { isActive: true };

  // aggregate() does not auto-cast strings to ObjectId — convert explicitly
  if (brand) query.brand = new Types.ObjectId(brand);
  if (search) query.title = { $regex: search, $options: "i" };
  if (model) query.model = model;
  if (category) query.category = category;

  // Only show products from active, non-paused vendors (sellers and admins).
  // Admins share the product feed with sellers; their sellerStatus defaults to "none" (not paused).
  const sellerFilter: Record<string, unknown> = {
    role: { $in: VENDOR_ROLES },
    isActive: true,
    sellerStatus: { $ne: "paused" },
  };
  if (minRating !== undefined) sellerFilter.averageRating = { $gte: minRating };

  const activeSellerIds = await User.find(sellerFilter).distinct("_id");

  if (seller) {
    // Store page: skip entirely if seller is paused or deleted
    const isActive = activeSellerIds.some((id) => id.toString() === seller);
    if (!isActive) return { products: [], total: 0, page, pages: 0 };
    query.seller = new Types.ObjectId(seller);
  } else {
    query.seller = { $in: activeSellerIds };
  }

  // Fixed timestamps per request — keeps sort stable across all pages of the same session
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [total, products] = await Promise.all([
    Product.countDocuments(query),
    Product.aggregate([
      { $match: query },
      {
        $lookup: {
          from: "users",
          localField: "seller",
          foreignField: "_id",
          as: "sellerData",
          pipeline: [
            { $project: { name: 1, storeInfo: 1, averageRating: 1, totalReviews: 1 } },
          ],
        },
      },
      {
        $addFields: {
          seller: { $arrayElemAt: ["$sellerData", 0] },

          // Bayesian-smoothed reputation score.
          // Sellers with 0 reviews get a neutral ~3.5 instead of 0, preventing
          // new sellers from being buried below every rated seller.
          // Formula: (reviews × rating + m × C) / (reviews + m)   m=3, C=3.5
          _bayesianScore: {
            $divide: [
              {
                $add: [
                  {
                    $multiply: [
                      { $ifNull: [{ $arrayElemAt: ["$sellerData.totalReviews", 0] }, 0] },
                      { $ifNull: [{ $arrayElemAt: ["$sellerData.averageRating", 0] }, 0] },
                    ],
                  },
                  10.5,  // m × C = 3 × 3.5
                ],
              },
              {
                $add: [
                  { $ifNull: [{ $arrayElemAt: ["$sellerData.totalReviews", 0] }, 0] },
                  3,
                ],
              },
            ],
          },

          // Recency bucket: 0 = last 7 days, 1 = last 30 days, 2 = older.
          // Bucket 0 always surfaces first so newly uploaded products are immediately visible.
          _recencyBucket: {
            $switch: {
              branches: [
                { case: { $gte: ["$createdAt", sevenDaysAgo] }, then: 0 },
                { case: { $gte: ["$createdAt", thirtyDaysAgo] }, then: 1 },
              ],
              default: 2,
            },
          },
        },
      },
      // Store view: sort by seller-defined display order, then by creation date.
      // Global catalog: Bayesian reputation primary, creation date tiebreaker.
      {
        $sort: (seller
          ? { displayOrder: 1, createdAt: -1 }
          : { _recencyBucket: 1, _bayesianScore: -1, createdAt: -1 }
        ) as Record<string, 1 | -1>,
      },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      {
        $lookup: {
          from: "brands",
          localField: "brand",
          foreignField: "_id",
          as: "brandData",
          pipeline: [{ $project: { name: 1, iconUrl: 1 } }],
        },
      },
      {
        $addFields: {
          brand: { $arrayElemAt: ["$brandData", 0] },
        },
      },
      { $project: { sellerData: 0, brandData: 0, _bayesianScore: 0, _recencyBucket: 0 } },
    ]),
  ]);

  return { products, total, page, pages: Math.ceil(total / limit) };
};

/**
 * Returns up to 6 active products similar to the given product.
 * Similarity criteria: same brand (required) + same category (when present),
 * excluding the product itself. Only includes products from active, non-paused vendors.
 * @throws If the reference product is not found or inactive
 */
export const getSimilarProducts = async (id: string) => {
  const product = await Product.findById(id);
  if (!product || !product.isActive) throw new Error("Product not found");

  const activeSellerIds = await User.find({
    role: { $in: VENDOR_ROLES },
    isActive: true,
    sellerStatus: { $ne: "paused" },
  }).distinct("_id");

  const query: Record<string, unknown> = {
    _id: { $ne: product._id },
    brand: product.brand,
    isActive: true,
    seller: { $in: activeSellerIds },
  };
  if (product.category) query.category = product.category;

  return Product.find(query)
    .populate("brand", "name iconUrl")
    .populate("seller", "name storeInfo phone")
    .limit(6)
    .sort({ createdAt: -1 });
};

/**
 * Returns all non-deleted products belonging to the authenticated user.
 * Includes system-paused products (isActive=false, pausedBySystem=true) so sellers
 * can see which products are temporarily hidden by admin action.
 * Excludes explicitly deleted products (isActive=false, pausedBySystem=false).
 */
export const getMyProducts = async (userId: string) => {
  return Product.find({
    seller: userId,
    $or: [{ isActive: true }, { pausedBySystem: true }],
  })
    .populate("brand", "name iconUrl")
    .sort({ displayOrder: 1, createdAt: -1 });
};

/**
 * Returns a single active product with populated brand and seller fields.
 * Also verifies the seller is active and not paused — prevents returning
 * products from deleted or suspended vendors when fetched directly by ID.
 * @throws If the product is not found, inactive, or its seller is unavailable
 */
export const getProductById = async (id: string) => {
  const raw = await Product.findOne({ _id: id, isActive: true }).select("seller");
  if (!raw) throw new Error("Product not found");

  const sellerOk = await User.exists({
    _id: raw.seller,
    role: { $in: VENDOR_ROLES },
    isActive: true,
    sellerStatus: { $ne: "paused" },
  });
  if (!sellerOk) throw new Error("Product not found");

  return Product.findById(id)
    .populate("brand", "name iconUrl")
    .populate("seller", "name storeInfo phone");
};

/**
 * Uploads images to Cloudinary and creates a new product.
 * @param files - Multer files; between 1 and 3 images required
 * @param sellerId - ObjectId of the authenticated seller
 * @throws If no images are provided or more than 3 are uploaded
 */
export const createProduct = async (
  data: {
    title: string;
    model: string;
    description?: string;
    category?: ProductCategory;
    condition?: "nuevo" | "sin_uso" | "usado";
    price: number;
    stock: number;
    brand: string;
  },
  files: Express.Multer.File[],
  sellerId: string
) => {
  if (!files || files.length === 0) throw new Error("At least 1 image is required");
  if (files.length > 3) throw new Error("Maximum 3 images allowed");

  const [images, resolvedBrand] = await Promise.all([
    Promise.all(files.map((f) => uploadToCloudinary(f.buffer, "products"))),
    resolveValidBrandId(data.brand),
  ]);

  return Product.create({ ...data, brand: resolvedBrand, images, seller: sellerId });
};

/**
 * Updates a product's fields. Sellers can only edit their own products; admins can edit any.
 * Replaces all images if new files are provided.
 * @throws If the product is not found, the user is forbidden, or too many images are given
 */
export const updateProduct = async (
  id: string,
  data: Partial<{
    title: string;
    model: string;
    description: string;
    category: ProductCategory;
    condition: "nuevo" | "sin_uso" | "usado";
    price: number;
    stock: number;
    brand: string;
    isActive: boolean;
  }>,
  files: Express.Multer.File[],
  userId: string,
  userRole: string,
  /** Cloudinary URLs from the existing product that the client wants to keep.
   *  When provided, only these URLs survive; any URL not in the list is deleted
   *  from Cloudinary. When undefined, existing images are left untouched. */
  keptImages?: string[]
) => {
  const product = await Product.findById(id);
  if (!product) throw new Error("Product not found");
  if (userRole !== "admin" && product.seller.toString() !== userId) {
    throw new Error("Forbidden");
  }

  const update: Record<string, unknown> = { ...data };

  if (data.brand) {
    update.brand = await resolveValidBrandId(data.brand);
  }

  const hasNewFiles = files && files.length > 0;
  const hasImageUpdate = hasNewFiles || keptImages !== undefined;

  if (hasImageUpdate) {
    // Kept images: explicit list if provided, otherwise all current images stay
    const kept = keptImages ?? [...(product.images ?? [])];

    const newCount = hasNewFiles ? files.length : 0;
    const totalCount = kept.length + newCount;

    if (totalCount === 0) throw new Error("El producto debe tener al menos 1 imagen");
    if (totalCount > 3) throw new Error("Máximo 3 fotos por producto");

    // Only delete from Cloudinary the URLs explicitly dropped by the client
    const removedUrls = (product.images ?? []).filter((url) => !kept.includes(url));
    if (removedUrls.length > 0) {
      await Promise.all(removedUrls.map((url) => deleteFromCloudinary(url)));
    }

    // Upload new files and append them after the kept images
    const uploadedUrls = hasNewFiles
      ? await Promise.all(files.map((f) => uploadToCloudinary(f.buffer, "products")))
      : [];

    update.images = [...kept, ...uploadedUrls];
  }

  return Product.findByIdAndUpdate(id, update, { new: true, runValidators: true });
};

/**
 * Bulk-updates displayOrder for a list of products.
 * Sellers can only reorder their own products; admins can reorder any.
 * @throws If any product doesn't belong to the requesting seller
 */
export const reorderProducts = async (
  userId: string,
  userRole: string,
  items: Array<{ _id: string; displayOrder: number }>
) => {
  if (items.length === 0) return;

  if (userRole !== "admin") {
    const owned = await Product.find({
      _id: { $in: items.map((i) => i._id) },
      seller: userId,
    }).select("_id");
    if (owned.length !== items.length) throw new Error("Forbidden");
  }

  await Product.bulkWrite(
    items.map(({ _id, displayOrder }) => ({
      updateOne: {
        filter: { _id },
        update: { $set: { displayOrder } },
      },
    }))
  );
};

/**
 * Soft-deletes a product by setting isActive to false.
 * Sellers can only delete their own products; admins can delete any.
 * @throws If the product is not found or the user is forbidden
 */
export const deleteProduct = async (
  id: string,
  userId: string,
  userRole: string
) => {
  const product = await Product.findById(id);
  if (!product) throw new Error("Product not found");
  if (userRole !== "admin" && product.seller.toString() !== userId) {
    throw new Error("Forbidden");
  }

  product.isActive = false;
  product.pausedBySystem = false; // Explicit delete — must not be resurrected on seller reactivation
  await product.save();

  // Remove from all favorites arrays — avoids accumulating dead references
  await User.updateMany(
    { favorites: product._id },
    { $pull: { favorites: product._id } }
  );

  return product;
};
