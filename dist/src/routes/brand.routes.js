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
const brandController = __importStar(require("../controllers/brand.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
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
router.patch("/reorder", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), brandController.reorderBrands);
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
router.post("/", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), upload_middleware_1.uploadMultiple.fields([
    { name: "icon", maxCount: 1 },
    { name: "promoImage", maxCount: 1 },
]), brandController.createBrand);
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
router.put("/:id", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), upload_middleware_1.uploadMultiple.fields([
    { name: "icon", maxCount: 1 },
    { name: "promoImage", maxCount: 1 },
]), brandController.updateBrand);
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
router.delete("/:id", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), brandController.deleteBrand);
exports.default = router;
//# sourceMappingURL=brand.routes.js.map