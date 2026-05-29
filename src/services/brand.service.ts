import Brand from "../models/Brand.model";
import Product from "../models/Product.model";

// Module-level cache — avoids repeated DB lookups after the first call.
let _othersBrandId: string | null = null;

/** Returns the ObjectId of the "Otros" system brand. Cached after first lookup. */
export const getOthersBrandId = async (): Promise<string> => {
  if (_othersBrandId) return _othersBrandId;
  const brand = await Brand.findOne({ isSystemBrand: true }).select("_id");
  if (!brand) {
    throw new Error(
      "System brand 'Otros' not found — ensure server ran ensureOthersBrand()"
    );
  }
  _othersBrandId = brand._id.toString();
  return _othersBrandId;
};

/** Returns all active brands sorted by display order, then alphabetically. */
export const getAllBrands = async () => {
  return Brand.find({ isActive: true }).sort({ order: 1, name: 1 });
};

/**
 * Returns a single brand by ID.
 * @throws If the brand is not found
 */
export const getBrandById = async (id: string) => {
  const brand = await Brand.findById(id);
  if (!brand) throw new Error("Brand not found");
  return brand;
};

/**
 * Creates a new brand with optional icon and promo image URLs.
 * @throws If a brand with the same name already exists
 */
export const createBrand = async (data: {
  name: string;
  iconUrl?: string;
  promoImageUrl?: string;
  order?: number;
}) => {
  const existing = await Brand.findOne({ name: data.name });
  if (existing) throw new Error("Brand already exists");
  return Brand.create(data);
};

/**
 * Updates an existing brand's fields. Strips isSystemBrand — clients cannot change that flag.
 * Rejects name changes on the system brand.
 * @throws If the brand is not found, or if attempting to rename the system brand
 */
export const updateBrand = async (
  id: string,
  data: Partial<{
    name: string;
    iconUrl: string;
    promoImageUrl: string;
    order: number;
    isActive: boolean;
    isSystemBrand: boolean;
  }>
) => {
  const brand = await Brand.findById(id);
  if (!brand) throw new Error("Brand not found");

  if (brand.isSystemBrand && data.name !== undefined && data.name !== brand.name) {
    throw new Error("No se puede renombrar la marca del sistema");
  }

  // Clients cannot change isSystemBrand regardless of what they send
  const { isSystemBrand: _strip, ...safeData } = data;

  return Brand.findByIdAndUpdate(id, safeData, { new: true, runValidators: true });
};

/**
 * Bulk-updates the `order` field for a list of brands.
 * Admin-only operation.
 */
export const reorderBrands = async (
  items: Array<{ _id: string; order: number }>
) => {
  if (items.length === 0) return;

  await Brand.bulkWrite(
    items.map(({ _id, order }) => ({
      updateOne: {
        filter: { _id },
        update: { $set: { order } },
      },
    }))
  );
};

/**
 * Soft-deletes a brand. Before deactivating, reassigns all products
 * (active or inactive) that reference this brand to the "Otros" system brand.
 * @throws If the brand is not found or is the system brand
 */
export const deleteBrand = async (id: string) => {
  const brand = await Brand.findById(id);
  if (!brand) throw new Error("Brand not found");
  if (brand.isSystemBrand) {
    throw new Error("No se puede eliminar la marca del sistema");
  }

  const othersBrandId = await getOthersBrandId();

  // Cascade: reassign all products referencing this brand before deactivating it
  await Product.updateMany({ brand: brand._id }, { brand: othersBrandId });

  brand.isActive = false;
  await brand.save();
  return brand;
};
