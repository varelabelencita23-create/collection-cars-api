import Brand from "../models/Brand.model";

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
 * Updates an existing brand's fields.
 * @throws If the brand is not found
 */
export const updateBrand = async (
  id: string,
  data: Partial<{
    name: string;
    iconUrl: string;
    promoImageUrl: string;
    order: number;
    isActive: boolean;
  }>
) => {
  const brand = await Brand.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
  if (!brand) throw new Error("Brand not found");
  return brand;
};

/**
 * Soft-deletes a brand by setting isActive to false.
 * @throws If the brand is not found
 */
export const deleteBrand = async (id: string) => {
  const brand = await Brand.findByIdAndUpdate(
    id,
    { isActive: false },
    { new: true }
  );
  if (!brand) throw new Error("Brand not found");
  return brand;
};
