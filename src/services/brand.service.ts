import Brand from "../models/Brand.model";
import Product from "../models/Product.model";

let _othersBrandId: string | null = null;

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

export const getAllBrands = async () => {
  return Brand.find({ isActive: true }).sort({ order: 1, name: 1 });
};


export const getBrandById = async (id: string) => {
  const brand = await Brand.findById(id);
  if (!brand) throw new Error("Brand not found");
  return brand;
};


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

  const { isSystemBrand: _strip, ...safeData } = data;

  return Brand.findByIdAndUpdate(id, safeData, { new: true, runValidators: true });
};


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


export const deleteBrand = async (id: string) => {
  const brand = await Brand.findById(id);
  if (!brand) throw new Error("Brand not found");
  if (brand.isSystemBrand) {
    throw new Error("No se puede eliminar la marca del sistema");
  }

  const othersBrandId = await getOthersBrandId();

  await Product.updateMany({ brand: brand._id }, { brand: othersBrandId });

  brand.isActive = false;
  await brand.save();
  return brand;
};
