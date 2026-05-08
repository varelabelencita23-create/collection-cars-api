import { Router } from "express";
import * as storeController from "../controllers/store.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { upload } from "../middleware/upload.middleware";

const router = Router();

/**
 * @openapi
 * /api/store/me:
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
router.get("/me", authMiddleware, roleMiddleware("seller"), storeController.getMyStore);

/**
 * @openapi
 * /api/store/me:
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
  roleMiddleware("seller"),
  upload.single("banner"),
  storeController.updateMyStore
);

export default router;
