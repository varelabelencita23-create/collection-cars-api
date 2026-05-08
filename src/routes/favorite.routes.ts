import { Router } from "express";
import * as favoriteController from "../controllers/favorite.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

/**
 * @openapi
 * /api/favorites:
 *   get:
 *     tags: [Favorites]
 *     summary: Get the authenticated user's favorite products
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of favorite products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 favorites:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 *       401:
 *         description: Unauthorized
 */
router.get("/", authMiddleware, favoriteController.getFavorites);

/**
 * @openapi
 * /api/favorites/{productId}:
 *   post:
 *     tags: [Favorites]
 *     summary: Add a product to favorites
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ObjectId
 *     responses:
 *       200:
 *         description: Updated favorites list
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Product not found
 *   delete:
 *     tags: [Favorites]
 *     summary: Remove a product from favorites
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ObjectId
 *     responses:
 *       200:
 *         description: Updated favorites list
 *       401:
 *         description: Unauthorized
 */
router.post("/:productId", authMiddleware, favoriteController.addFavorite);
router.delete("/:productId", authMiddleware, favoriteController.removeFavorite);

export default router;
