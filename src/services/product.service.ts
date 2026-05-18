import Product from "../models/Product.model";
import User from "../models/User.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";

/**
 * Returns a paginated list of active products with populated brand and seller fields.
 * @param filters.brand - Filter by brand ObjectId
 * @param filters.seller - Filter by seller ObjectId
 * @param filters.search - Case-insensitive partial match on title
 * @param filters.model - Exact match on model field
 * @param filters.page - Page number (default 1)
 * @param filters.limit - Results per page (default 12)
 */
export const getProducts = async (filters: {
  brand?: string;
  seller?: string;
  search?: string;
  model?: string;
  page?: number;
  limit?: number;
}) => {
  const { brand, seller, search, model, page = 1, limit = 20 } = filters;
  const query: Record<string, unknown> = { isActive: true };

  if (brand) query.brand = brand;
  if (search) query.title = { $regex: search, $options: "i" };
  if (model) query.model = model;

  // Only show products from sellers that are active and not paused
  const activeSellerIds = await User.find({
    role: "seller",
    isActive: true,
    sellerStatus: { $ne: "paused" },
  }).distinct("_id");

  if (seller) {
    // Store page: skip entirely if seller is paused or deleted
    const isActive = activeSellerIds.some((id) => id.toString() === seller);
    if (!isActive) return { products: [], total: 0, page, pages: 0 };
    query.seller = seller;
  } else {
    query.seller = { $in: activeSellerIds };
  }

  const [products, total] = await Promise.all([
    Product.find(query)
      .populate("brand", "name iconUrl")
      .populate("seller", "name storeInfo")
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Product.countDocuments(query),
  ]);

  return { products, total, page, pages: Math.ceil(total / limit) };
};

/**
 * Returns up to 6 active products similar to the given product.
 * Similarity criteria: same brand (required) + same category (when present),
 * excluding the product itself.
 * @throws If the reference product is not found or inactive
 */
export const getSimilarProducts = async (id: string) => {
  const product = await Product.findById(id);
  if (!product || !product.isActive) throw new Error("Product not found");

  const query: Record<string, unknown> = {
    _id: { $ne: product._id },
    brand: product.brand,
    isActive: true,
  };
  if (product.category) query.category = product.category;

  return Product.find(query)
    .populate("brand", "name iconUrl")
    .populate("seller", "name storeInfo")
    .limit(6)
    .sort({ createdAt: -1 });
};

/**
 * Returns all products (active and inactive) belonging to the authenticated user.
 */
export const getMyProducts = async (userId: string) => {
  return Product.find({ seller: userId })
    .populate("brand", "name iconUrl")
    .sort({ createdAt: -1 });
};

/**
 * Returns a single active product with populated brand and seller fields.
 * @throws If the product is not found or is inactive
 */
export const getProductById = async (id: string) => {
  const product = await Product.findById(id)
    .populate("brand", "name iconUrl")
    .populate("seller", "name storeInfo");
  if (!product || !product.isActive) throw new Error("Product not found");
  return product;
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
    category?: string;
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

  const images = await Promise.all(
    files.map((f) => uploadToCloudinary(f.buffer, "products"))
  );

  return Product.create({ ...data, images, seller: sellerId });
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
    category: string;
    condition: "nuevo" | "sin_uso" | "usado";
    price: number;
    stock: number;
    brand: string;
    isActive: boolean;
  }>,
  files: Express.Multer.File[],
  userId: string,
  userRole: string
) => {
  const product = await Product.findById(id);
  if (!product) throw new Error("Product not found");
  if (userRole !== "admin" && product.seller.toString() !== userId) {
    throw new Error("Forbidden");
  }

  const update: Record<string, unknown> = { ...data };

  if (files && files.length > 0) {
    if (files.length > 3) throw new Error("Máximo 3 fotos por producto");
    if (product.images?.length) {
      await Promise.all(product.images.map((url) => deleteFromCloudinary(url)));
    }
    update.images = await Promise.all(
      files.map((f) => uploadToCloudinary(f.buffer, "products"))
    );
  }

  return Product.findByIdAndUpdate(id, update, { new: true, runValidators: true });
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
  await product.save();
  return product;
};
