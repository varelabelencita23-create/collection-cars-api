import { Router } from "express";
import * as promotionController from "../controllers/promotion.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadSingle } from "../middleware/upload.middleware";

const router = Router();

/**
 * @openapi
 * /api/promotions:
 *   get:
 *     tags: [Promotions]
 *     summary: Get all active promotions ordered by order field
 *     security: []
 *     responses:
 *       200:
 *         description: Array of active promotions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 promotions:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Promotion'
 */
router.get("/", promotionController.getPromotions);

router.get(
  "/admin/all",
  authMiddleware,
  roleMiddleware("admin"),
  promotionController.getAdminPromotions
);

router.get("/store/:storeId", promotionController.getPromotionsByStore);

/**
 * @openapi
 * /api/promotions:
 *   post:
 *     tags: [Promotions]
 *     summary: Create a promotion (admin only, max 4 active)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [type, image]
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [offer, new_store]
 *               order:
 *                 type: integer
 *                 default: 0
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Promotion created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 promotion:
 *                   $ref: '#/components/schemas/Promotion'
 *       400:
 *         description: Missing required fields
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       409:
 *         description: Maximum 4 active promotions already reached
 */
router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res, next) => {
    uploadSingle.single("image")(req, res, (err) => {
      if (err) {
        console.error("[upload] multer error:", err);
        res.status(400).json({ success: false, message: err.message ?? "File upload error" });
        return;
      }
      next();
    });
  },
  promotionController.createPromotion
);

/**
 * @openapi
 * /api/promotions/{id}:
 *   patch:
 *     tags: [Promotions]
 *     summary: Update a promotion's isActive and/or order (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               isActive:
 *                 type: boolean
 *               order:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Promotion updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 promotion:
 *                   $ref: '#/components/schemas/Promotion'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: Promotion not found
 *       409:
 *         description: Maximum 4 active promotions already reached
 */
router.patch(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  promotionController.updatePromotion
);

/**
 * @openapi
 * /api/promotions/{id}:
 *   delete:
 *     tags: [Promotions]
 *     summary: Delete a promotion and its Cloudinary image (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Promotion deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Promotion deleted
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: Promotion not found
 */
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  promotionController.deletePromotion
);

router.delete(
  "/store/:storeId",
  authMiddleware,
  roleMiddleware("admin"),
  promotionController.deletePromotionsByStore
);

export default router;
