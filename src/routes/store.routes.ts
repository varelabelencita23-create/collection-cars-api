import { Router } from "express";
import * as storeController from "../controllers/store.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadSingle } from "../middleware/upload.middleware";

const router = Router();

/**
 * @openapi
 * /api/stores:
 *   get:
 *     tags: [Store]
 *     summary: List all active stores
 *     responses:
 *       200:
 *         description: Array of stores
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 stores:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/StoreInfo'
 */
router.get("/", storeController.getAllStores);

/**
 * @openapi
 * /api/stores/me:
 *   get:
 *     tags: [Store]
 *     summary: Get the authenticated seller's store
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Store info
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 store:
 *                   $ref: '#/components/schemas/StoreInfo'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – seller role required
 *       404:
 *         description: Store not found
 */
router.get("/me", authMiddleware, roleMiddleware("seller", "admin"), storeController.getMyStore);

/**
 * @openapi
 * /api/stores/me:
 *   put:
 *     tags: [Store]
 *     summary: Update the authenticated seller's store
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               storeName:
 *                 type: string
 *                 example: Jane's Collectibles
 *               description:
 *                 type: string
 *               whatsappNumber:
 *                 type: string
 *                 example: "+5491122334455"
 *               instagramUrl:
 *                 type: string
 *               facebookUrl:
 *                 type: string
 *               banner:
 *                 type: string
 *                 format: binary
 *                 description: Store banner image
 *     responses:
 *       200:
 *         description: Store updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 storeInfo:
 *                   $ref: '#/components/schemas/StoreInfo'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – seller role required
 */
router.put(
  "/me",
  authMiddleware,
  roleMiddleware("seller", "admin"),
  uploadSingle.single("banner"),
  storeController.updateMyStore
);

/**
 * @openapi
 * /api/stores/{id}:
 *   get:
 *     tags: [Store]
 *     summary: Get a store profile and its active products
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Store and products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 store:
 *                   $ref: '#/components/schemas/StoreInfo'
 *                 products:
 *                   type: array
 *                   items:
 *                     type: object
 *       404:
 *         description: Store not found
 */
router.get("/:id", storeController.getStoreById);

/**
 * @openapi
 * /api/stores/{id}/promo-image:
 *   post:
 *     tags: [Store]
 *     summary: Set a promotional image for a store (admin only, max 10 stores)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Promo image set
 *       400:
 *         description: Missing image file
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: Store not found
 *       409:
 *         description: Maximum 10 stores with promo image already reached
 */
router.post(
  "/:id/promo-image",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res, next) => {
    uploadSingle.single("image")(req, res, (err) => {
      if (err) {
        res.status(400).json({ success: false, message: err.message ?? "File upload error" });
        return;
      }
      next();
    });
  },
  storeController.setStorePromoImage
);

/**
 * @openapi
 * /api/stores/{id}/promo-image:
 *   delete:
 *     tags: [Store]
 *     summary: Delete a store's promotional image (admin only)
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
 *         description: Promo image deleted
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: Store not found or no promo image
 */
router.delete(
  "/:id/promo-image",
  authMiddleware,
  roleMiddleware("admin"),
  storeController.deleteStorePromoImage
);

export default router;
