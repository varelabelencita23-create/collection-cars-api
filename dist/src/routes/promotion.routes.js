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
const promotionController = __importStar(require("../controllers/promotion.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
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
router.get("/admin/all", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), promotionController.getAdminPromotions);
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
router.post("/", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), (req, res, next) => {
    upload_middleware_1.uploadSingle.single("image")(req, res, (err) => {
        if (err) {
            console.error("[upload] multer error:", err);
            res.status(400).json({ success: false, message: err.message ?? "File upload error" });
            return;
        }
        next();
    });
}, promotionController.createPromotion);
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
router.patch("/:id", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), promotionController.updatePromotion);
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
router.delete("/store/:storeId", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), promotionController.deletePromotionsByStore);
router.delete("/:id", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), promotionController.deletePromotion);
exports.default = router;
//# sourceMappingURL=promotion.routes.js.map