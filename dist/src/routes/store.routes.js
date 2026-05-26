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
const storeController = __importStar(require("../controllers/store.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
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
router.get("/me", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("seller", "admin"), storeController.getMyStore);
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
router.put("/me", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("seller", "admin"), upload_middleware_1.uploadSingle.single("banner"), storeController.updateMyStore);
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
router.post("/:id/promo-image", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), (req, res, next) => {
    upload_middleware_1.uploadSingle.single("image")(req, res, (err) => {
        if (err) {
            res.status(400).json({ success: false, message: err.message ?? "File upload error" });
            return;
        }
        next();
    });
}, storeController.setStorePromoImage);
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
router.delete("/:id/promo-image", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), storeController.deleteStorePromoImage);
exports.default = router;
//# sourceMappingURL=store.routes.js.map