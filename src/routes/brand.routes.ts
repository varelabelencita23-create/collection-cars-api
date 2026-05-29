import { Router } from "express";
import * as brandController from "../controllers/brand.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadMultiple } from "../middleware/upload.middleware";

const router = Router();

/**
 * @openapi
 * /api/brands:
 *   get:
 *     tags: [Brands]
 *     summary: Get all brands
 *     security: []
 *     responses:
 *       200:
 *         description: List of brands
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 brands:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Brand'
 */
router.get("/", brandController.getAllBrands);

/**
 * PATCH /api/brands/reorder
 * Bulk-updates the `order` field for a list of brands.
 * Body: { items: [{ _id: string, order: number }] }
 * Admin only.
 */
router.patch(
  "/reorder",
  authMiddleware,
  roleMiddleware("admin"),
  brandController.reorderBrands
);

router.get("/:id", brandController.getBrandById);

/**
 * @openapi
 * /api/brands:
 *   post:
 *     tags: [Brands]
 *     summary: Create a brand (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Hot Wheels
 *               order:
 *                 type: integer
 *                 example: 1
 *               icon:
 *                 type: string
 *                 format: binary
 *               promoImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Brand created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 brand:
 *                   $ref: '#/components/schemas/Brand'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 */
router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  uploadMultiple.fields([
    { name: "icon", maxCount: 1 },
    { name: "promoImage", maxCount: 1 },
  ]),
  brandController.createBrand
);

/**
 * @openapi
 * /api/brands/{id}:
 *   put:
 *     tags: [Brands]
 *     summary: Update a brand (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Brand ObjectId
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               order:
 *                 type: integer
 *               icon:
 *                 type: string
 *                 format: binary
 *               promoImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Brand updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 brand:
 *                   $ref: '#/components/schemas/Brand'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: Brand not found
 */
router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  uploadMultiple.fields([
    { name: "icon", maxCount: 1 },
    { name: "promoImage", maxCount: 1 },
  ]),
  brandController.updateBrand
);

/**
 * @openapi
 * /api/brands/{id}:
 *   delete:
 *     tags: [Brands]
 *     summary: Delete a brand (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Brand ObjectId
 *     responses:
 *       200:
 *         description: Brand deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 brand:
 *                   $ref: '#/components/schemas/Brand'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: Brand not found
 */
router.delete("/:id", authMiddleware, roleMiddleware("admin"), brandController.deleteBrand);

export default router;
