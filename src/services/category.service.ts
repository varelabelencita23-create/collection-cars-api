import Category from "../models/Category.model";

/** Default seed values — mirror the product model enum so filters stay consistent. */
const DEFAULT_CATEGORIES = [
  "Mainline",
  "Premium",
  "Treasure Hunt",
  "Super Treasure Hunt",
  "Rare",
  "JDM",
  "Muscle Cars",
];

/**
 * Ensures all default categories exist in the DB.
 * Runs on server startup; idempotent.
 */
export const seedCategories = async (): Promise<void> => {
  const existing = await Category.find({}).select("name");
  const existingNames = new Set(existing.map((c) => c.name));

  const toInsert = DEFAULT_CATEGORIES
    .filter((name) => !existingNames.has(name))
    .map((name, i) => ({
      name,
      displayOrder: existing.length + i,
      isActive: true,
    }));

  if (toInsert.length > 0) {
    await Category.insertMany(toInsert);
    console.log(`[seed] ✅ ${toInsert.length} categoría(s) creada(s)`);
  }
};

/** Returns all active categories sorted by displayOrder, then alphabetically. */
export const getCategories = async () => {
  return Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 });
};

/**
 * Bulk-updates displayOrder for a list of categories.
 * Admin-only operation.
 */
export const reorderCategories = async (
  items: Array<{ _id: string; displayOrder: number }>
) => {
  if (items.length === 0) return;

  await Category.bulkWrite(
    items.map(({ _id, displayOrder }) => ({
      updateOne: {
        filter: { _id },
        update: { $set: { displayOrder } },
      },
    }))
  );
};
