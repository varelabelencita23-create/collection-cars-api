import { Types } from "mongoose";
import Product, { ProductCategory } from "../models/Product.model";
import Brand from "../models/Brand.model";
import User, { VENDOR_ROLES } from "../models/User.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";
import { getOthersBrandId } from "./brand.service";


const resolveValidBrandId = async (brandId: string): Promise<string> => {
  const brand = await Brand.findById(brandId).select("_id isActive");
  if (brand && brand.isActive) return brandId;
  return getOthersBrandId();
};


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
  const query: Record<string, unknown> = {
    isActive: true,
    hidden: { $ne: true },
  };

  if (brand) query.brand = new Types.ObjectId(brand);
  if (search) query.title = { $regex: search, $options: "i" };
  if (model) query.model = model;
  if (category) query.category = category;


  const sellerFilter: Record<string, unknown> = {
    role: { $in: VENDOR_ROLES },
    isActive: true,
    sellerStatus: { $ne: "paused" },
  };
  if (minRating !== undefined) sellerFilter.averageRating = { $gte: minRating };

  const activeSellerIds = await User.find(sellerFilter).distinct("_id");

  if (seller) {
    const isActive = activeSellerIds.some((id) => id.toString() === seller);
    if (!isActive) return { products: [], total: 0, page, pages: 0 };
    query.seller = new Types.ObjectId(seller);
  } else {
    query.seller = { $in: activeSellerIds };
  }

  const seventyTwoHoursAgo = new Date(Date.now() - 72 * 60 * 60 * 1000);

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

          _randomSeed: { $rand: {} },

          _recencyBucket: {
            $cond: {
              if: { $gte: ["$createdAt", seventyTwoHoursAgo] },
              then: 0,
              else: 1,
            },
          },

          // Out-of-stock products always go to the end of the listing.
          _stockBucket: {
            $cond: {
              if: { $gt: ["$stock", 0] },
              then: 0,
              else: 1,
            },
          },
        },
      },
      {
        $sort: (seller
          ? { _stockBucket: 1, displayOrder: 1, createdAt: -1 }
          : { _stockBucket: 1, _recencyBucket: 1, _randomSeed: 1 }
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
      { $project: { sellerData: 0, brandData: 0, _randomSeed: 0, _recencyBucket: 0, _stockBucket: 0 } },
    ]),
  ]);

  return { products, total, page, pages: Math.ceil(total / limit) };
};


export const countActiveProducts = async (): Promise<number> => {
  const activeSellerIds = await User.find({
    role: { $in: VENDOR_ROLES },
    isActive: true,
    sellerStatus: { $ne: "paused" },
  }).distinct("_id");

  return Product.countDocuments({ isActive: true, seller: { $in: activeSellerIds } });
};


export const getSimilarProducts = async (id: string) => {
  const product = await Product.findById(id);
  if (!product || !product.isActive || product.hidden) throw new Error("Product not found");

  const activeSellerIds = await User.find({
    role: { $in: VENDOR_ROLES },
    isActive: true,
    sellerStatus: { $ne: "paused" },
  }).distinct("_id");

  const query: Record<string, unknown> = {
    _id: { $ne: product._id },
    brand: product.brand,
    isActive: true,
    hidden: { $ne: true },
    seller: { $in: activeSellerIds },
  };
  if (product.category) query.category = product.category;

  return Product.find(query)
    .populate("brand", "name iconUrl")
    .populate("seller", "name storeInfo phone")
    .limit(6)
    .sort({ createdAt: -1 });
};


export const getMyProducts = async (userId: string) => {
  return Product.find({
    seller: userId,
    $or: [{ isActive: true }, { pausedBySystem: true }],
  })
    .populate("brand", "name iconUrl")
    .sort({ displayOrder: 1, createdAt: -1 });
};


export const getProductById = async (id: string) => {
  const raw = await Product.findOne({
    _id: id,
    isActive: true,
    hidden: { $ne: true },
  }).select("seller");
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
    hidden: boolean;
  }>,
  files: Express.Multer.File[],
  userId: string,
  userRole: string,
  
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
    const kept = keptImages ?? [...(product.images ?? [])];

    const newCount = hasNewFiles ? files.length : 0;
    const totalCount = kept.length + newCount;

    if (totalCount === 0) throw new Error("El producto debe tener al menos 1 imagen");
    if (totalCount > 3) throw new Error("Máximo 3 fotos por producto");

    const removedUrls = (product.images ?? []).filter((url) => !kept.includes(url));
    if (removedUrls.length > 0) {
      await Promise.all(removedUrls.map((url) => deleteFromCloudinary(url)));
    }

    const uploadedUrls = hasNewFiles
      ? await Promise.all(files.map((f) => uploadToCloudinary(f.buffer, "products")))
      : [];

    update.images = [...kept, ...uploadedUrls];
  }

  // Populate brand so clients get { _id, name } instead of a raw ObjectId string.
  return Product.findByIdAndUpdate(id, update, { new: true, runValidators: true })
    .populate("brand", "name iconUrl");
};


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

export const toggleProductVisibility = async (
    id: string,
    userId: string,
    userRole: string
) => {
  const product = await Product.findById(id);

  if (!product) {
    throw new Error("Product not found");
  }

  if (
      userRole !== "admin" &&
      product.seller.toString() !== userId
  ) {
    throw new Error("Forbidden");
  }

  product.hidden = !product.hidden;

  await product.save();

  // Populate brand so clients get { _id, name } instead of a raw ObjectId string.
  await product.populate("brand", "name iconUrl");

  return product;
};

export const deleteProduct = async (
    id: string,
    userId: string,
    userRole: string
) => {
  const product = await Product.findById(id);

  if (!product) throw new Error("Product not found");

  if (
      userRole !== "admin" &&
      product.seller.toString() !== userId
  ) {
    throw new Error("Forbidden");
  }

  // Sacarlo de favoritos
  await User.updateMany(
      {favorites: product._id},
      {$pull: {favorites: product._id}}
  );

// Borrar imágenes de Cloudinary
  await Promise.allSettled(
      product.images.map((img) => deleteFromCloudinary(img))
  );

// Borrar el producto de Mongo
  await product.deleteOne();

  return {success: true};
}
