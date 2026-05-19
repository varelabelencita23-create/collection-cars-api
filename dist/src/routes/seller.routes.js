"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sellerController = __importStar(require("../controllers/seller.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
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
router.post("/", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("buyer"), upload_middleware_1.uploadMultiple.fields([
    { name: "idDocument", maxCount: 1 },
    { name: "productPhoto1", maxCount: 1 },
    { name: "productPhoto2", maxCount: 1 },
]), sellerController.createSellerRequest);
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
router.get("/", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), sellerController.getAllRequests);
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
router.put("/:id/approve", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), sellerController.approveRequest);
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
router.put("/:id/reject", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), sellerController.rejectRequest);
router.patch("/:id/pause", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), sellerController.pauseSeller);
router.patch("/:id/reactivate", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), sellerController.reactivateSeller);
router.delete("/:id", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), sellerController.deleteSeller);
exports.default = router;
//# sourceMappingURL=seller.routes.js.map