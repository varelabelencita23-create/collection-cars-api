import { Types } from "mongoose";
import Catalog from "../models/Catalog.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";

export const getCatalogs = async (filters: {
  seller?: string;
  page?: number;
  limit?: number;
}) => {
  const { seller, page = 1, limit = 20 } = filters;
  const query: Record<string, unknown> = { isActive: true };
  if (seller) query.seller = new Types.ObjectId(seller);

  const skip = (page - 1) * limit;
  const [total, docs] = await Promise.all([
    Catalog.countDocuments(query),
    Catalog.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("seller", "name avatar storeInfo")
      .lean(),
  ]);

  const catalogs = docs.map(({ products, ...rest }) => ({
    ...rest,
    productCount: products.length,
  }));

  return { catalogs, total, page, pages: Math.ceil(total / limit) };
};

export const getMyCatalogs = async (sellerId: string) => {
  const docs = await Catalog.find({ seller: sellerId, isActive: true })
    .sort({ createdAt: -1 })
    .lean();

  return docs.map(({ products, ...rest }) => ({
    ...rest,
    productCount: products.length,
  }));
};

export const getCatalogById = async (id: string) => {
  const catalog = await Catalog.findById(id)
    .populate("seller", "name avatar storeInfo averageRating totalReviews")
    .populate({
      path: "products",
      match: { isActive: true, hidden: { $ne: true } },
      populate: [
        { path: "brand", select: "name iconUrl" },
        { path: "seller", select: "name avatar storeInfo averageRating totalReviews" },
      ],
    })
    .lean();

  if (!catalog || !catalog.isActive) throw new Error("Catalog not found");

  return {
    ...catalog,
    productCount: (catalog.products as unknown[]).length,
  };
};

const parseProductIds = (productsJson: string | undefined): Types.ObjectId[] | undefined => {
  if (productsJson === undefined) return undefined;
  try {
    const ids: string[] = JSON.parse(productsJson);
    if (!Array.isArray(ids)) return [];
    return ids
      .filter((id) => typeof id === "string" && Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
  } catch {
    return undefined;
  }
};

export const createCatalog = async (
  data: { title: string; description?: string; productsJson?: string },
  bannerFile: Express.Multer.File | undefined,
  sellerId: string
) => {
  if (!data.title?.trim()) throw new Error("El título es requerido");

  let bannerImage: string | undefined;
  if (bannerFile) {
    bannerImage = await uploadToCloudinary(bannerFile.buffer, "catalogs");
  }

  const productIds = parseProductIds(data.productsJson) ?? [];

  const catalog = await Catalog.create({
    title: data.title.trim(),
    description: data.description?.trim() || undefined,
    bannerImage,
    seller: new Types.ObjectId(sellerId),
    products: productIds,
  });

  return { ...catalog.toObject(), productCount: catalog.products.length };
};

export const updateCatalog = async (
  id: string,
  data: { title?: string; description?: string; productsJson?: string },
  bannerFile: Express.Multer.File | undefined,
  sellerId: string,
  role: string
) => {
  const catalog = await Catalog.findById(id);
  if (!catalog || !catalog.isActive) throw new Error("Catalog not found");
  if (role !== "admin" && catalog.seller.toString() !== sellerId) throw new Error("Forbidden");

  if (data.title?.trim()) catalog.title = data.title.trim();
  if (data.description !== undefined) {
    catalog.description = data.description.trim() || undefined;
  }

  if (bannerFile) {
    if (catalog.bannerImage) await deleteFromCloudinary(catalog.bannerImage);
    catalog.bannerImage = await uploadToCloudinary(bannerFile.buffer, "catalogs");
  }

  const parsedIds = parseProductIds(data.productsJson);
  if (parsedIds !== undefined) {
    catalog.products = parsedIds as Types.ObjectId[];
  }

  await catalog.save();
  return { ...catalog.toObject(), productCount: catalog.products.length };
};

export const deleteCatalog = async (id: string, sellerId: string, role: string) => {
  const catalog = await Catalog.findById(id);
  if (!catalog || !catalog.isActive) throw new Error("Catalog not found");
  if (role !== "admin" && catalog.seller.toString() !== sellerId) throw new Error("Forbidden");

  catalog.isActive = false;
  await catalog.save();
  return { _id: catalog._id };
};
