import { Router } from "express";
import * as sellerController from "../controllers/seller.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadMultiple } from "../middleware/upload.middleware";

const router = Router();

/**
 * @openapi
 * /api/seller-requests:
 *   post:
 *     tags: [Sellers]
 *     summary: Submit a seller request (buyer only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [businessName, description, contactName, contactEmail, contactPhone, idDocument, productImages]
 *             properties:
 *               businessName:
 *                 type: string
 *                 example: My Car Shop
 *               description:
 *                 type: string
 *               instagramUrl:
 *                 type: string
 *               facebookUrl:
 *                 type: string
 *               tiktokUrl:
 *                 type: string
 *               contactName:
 *                 type: string
 *               contactEmail:
 *                 type: string
 *                 format: email
 *               contactPhone:
 *                 type: string
 *               idDocument:
 *                 type: string
 *                 format: binary
 *                 description: ID document image (1 file)
 *               productImages:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 minItems: 2
 *                 maxItems: 2
 *                 description: Product sample images (exactly 2)
 *     responses:
 *       201:
 *         description: Seller request submitted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 request:
 *                   $ref: '#/components/schemas/SellerRequest'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – buyer role required
 */
router.post(
  "/",
  authMiddleware,
  roleMiddleware("buyer"),
  uploadMultiple.fields([
    { name: "idDocument", maxCount: 1 },
    { name: "productPhoto1", maxCount: 1 },
    { name: "productPhoto2", maxCount: 1 },
  ]),
  sellerController.createSellerRequest
);

/**
 * @openapi
 * /api/seller-requests:
 *   get:
 *     tags: [Sellers]
 *     summary: Get all seller requests (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, approved, rejected]
 *         description: Filter by request status
 *     responses:
 *       200:
 *         description: List of seller requests
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 requests:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/SellerRequest'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 */
router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.getAllRequests
);

/**
 * @openapi
 * /api/seller-requests/{id}/approve:
 *   put:
 *     tags: [Sellers]
 *     summary: Approve a seller request (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: SellerRequest ObjectId
 *     responses:
 *       200:
 *         description: Request approved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 request:
 *                   $ref: '#/components/schemas/SellerRequest'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: Request not found
 */
router.put(
  "/:id/approve",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.approveRequest
);

/**
 * @openapi
 * /api/seller-requests/{id}/reject:
 *   put:
 *     tags: [Sellers]
 *     summary: Reject a seller request (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: SellerRequest ObjectId
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               comment:
 *                 type: string
 *                 description: Reason for rejection
 *                 example: Insufficient documentation provided
 *     responses:
 *       200:
 *         description: Request rejected
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 request:
 *                   $ref: '#/components/schemas/SellerRequest'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: Request not found
 */
router.put(
  "/:id/reject",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.rejectRequest
);

router.patch(
  "/:id/pause",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.pauseSeller
);

router.patch(
  "/:id/reactivate",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.reactivateSeller
);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.deleteSeller
);

export default router;
