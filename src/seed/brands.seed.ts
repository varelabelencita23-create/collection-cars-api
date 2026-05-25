import Brand from "../models/Brand.model";

const BRANDS = [
  "Hot Wheels",
  "Matchbox",
  "Maisto",
  "Bburago",
  "Tomica",
  "Kyosho",
  "Greenlight",
  "Auto World",
  "Johnny Lightning",
  "M2 Machines",
];

export const seedBrands = async (): Promise<void> => {
  const count = await Brand.countDocuments();
  if (count > 0) return;

  const docs = BRANDS.map((name, index) => ({
    name,
    order: index + 1,
    isActive: true,
  }));

  await Brand.insertMany(docs);
  console.log(`[Seed] Inserted ${docs.length} brands`);
};

/**
 * Idempotent: ensures the "Otros" fallback brand exists with isSystemBrand: true.
 * Called on every server start. Used as cascade target when any other brand is deleted.
 */
export const ensureOthersBrand = async (): Promise<void> => {
  const existing = await Brand.findOne({ isSystemBrand: true });
  if (existing) return;

  await Brand.findOneAndUpdate(
    { name: "Otros" },
    { name: "Otros", isActive: true, order: 9999, isSystemBrand: true },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log("[Seed] Ensured 'Otros' system brand");
};
