import { Router } from "express";
import * as categoryController from "../controllers/category.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";

const router = Router();

/**
 * GET /api/categories
 * Returns all active categories ordered by displayOrder.
 * Public — used for filter chips in product browsing.
 */
router.get("/", categoryController.getCategories);

/**
 * PATCH /api/categories/reorder
 * Bulk-updates displayOrder for a list of categories.
 * Body: { items: [{ _id: string, displayOrder: number }] }
 * Admin only.
 */
router.patch(
  "/reorder",
  authMiddleware,
  roleMiddleware("admin"),
  categoryController.reorderCategories
);

export default router;
