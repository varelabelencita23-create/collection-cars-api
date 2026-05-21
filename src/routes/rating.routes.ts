import { Router } from "express";
import * as ratingController from "../controllers/rating.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

/**
 * @openapi
 * /api/ratings:
 *   post:
 *     tags: [Ratings]
 *     summary: Submit a rating for a seller (1–5 stars)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [sellerId, rating]
 *             properties:
 *               sellerId:
 *                 type: string
 *                 example: 665abc123def456789abcdef
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 4
 *     responses:
 *       201:
 *         description: Rating submitted
 *       400:
 *         description: Validation error or self-rating attempt
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Seller not found
 *       409:
 *         description: Already rated this seller
 */
router.post("/", authMiddleware, ratingController.createRating);

/**
 * @openapi
 * /api/ratings/seller/{id}:
 *   get:
 *     tags: [Ratings]
 *     summary: Get rating summary for a seller
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Seller User ObjectId
 *     responses:
 *       200:
 *         description: Seller rating summary
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 rating:
 *                   type: object
 *                   properties:
 *                     sellerId:
 *                       type: string
 *                     name:
 *                       type: string
 *                     storeName:
 *                       type: string
 *                     averageRating:
 *                       type: number
 *                       example: 4.3
 *                     totalReviews:
 *                       type: integer
 *                       example: 17
 *       404:
 *         description: Seller not found
 */
router.get("/seller/:id", ratingController.getSellerRating);

export default router;
