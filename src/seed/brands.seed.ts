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
