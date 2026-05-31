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
const userController = __importStar(require("../controllers/user.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
/**
 * @openapi
 * /api/users/me:
 *   put:
 *     tags: [Users]
 *     summary: Update the authenticated user's profile (name and/or avatar)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Lucía González
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Updated user profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
router.put("/me", auth_middleware_1.authMiddleware, upload_middleware_1.uploadSingle.single("avatar"), userController.updateProfile);
router.patch("/:id", auth_middleware_1.authMiddleware, upload_middleware_1.uploadSingle.single("avatar"), userController.updateProfileById);
/**
 * @openapi
 * /api/users/sellers:
 *   get:
 *     tags: [Users]
 *     summary: List all sellers (admin only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Array of seller users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 sellers:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       _id:
 *                         type: string
 *                       name:
 *                         type: string
 *                       email:
 *                         type: string
 *                       storeInfo:
 *                         type: object
 *                         properties:
 *                           storeName:
 *                             type: string
 *                       isActive:
 *                         type: boolean
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 */
router.get("/sellers", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.getSellers);
router.get("/buyers", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.getBuyers);
router.get("/admins", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.getAdmins);
/**
 * @openapi
 * /api/users/{id}/suspend:
 *   put:
 *     tags: [Users]
 *     summary: Toggle isActive for any user (admin only)
 *     description: >
 *       General-purpose toggle that flips `isActive` for any user type (buyer, seller, admin).
 *       Does **not** change `sellerStatus`. To pause a seller and update their status,
 *       use `PATCH /api/users/{id}/pause` instead.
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
 *         description: Updated active status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 isActive:
 *                   type: boolean
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: User not found
 */
router.put("/:id/suspend", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.suspendUser);
/**
 * @openapi
 * /api/users/{id}/pause:
 *   patch:
 *     tags: [Users]
 *     summary: Pause a seller (admin only)
 *     description: >
 *       Sets `sellerStatus` to `"paused"` and `isActive` to `false`.
 *       The frontend should check `sellerStatus === "paused"` to show the
 *       account-paused message to the seller.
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
 *         description: Seller paused
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: User is not a seller
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: User not found
 */
router.patch("/:id/pause", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.pauseSeller);
/**
 * @openapi
 * /api/users/{id}/reactivate:
 *   patch:
 *     tags: [Users]
 *     summary: Reactivate a paused seller (admin only)
 *     description: Restores `sellerStatus` to `"approved"` and `isActive` to `true`. Only works if the seller is currently paused.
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
 *         description: Seller reactivated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: Seller is not paused
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: User not found
 */
router.patch("/:id/reactivate", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.reactivateSeller);
/**
 * @openapi
 * /api/users/{id}/seller:
 *   delete:
 *     tags: [Users]
 *     summary: Degrade a seller back to buyer (admin only)
 *     description: >
 *       Sets `role` to `"buyer"`, `sellerStatus` to `"none"`, and removes `storeInfo`.
 *       The user keeps their account and purchase history.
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
 *         description: Seller degraded to buyer
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         description: User is not a seller
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden – admin role required
 *       404:
 *         description: User not found
 */
router.delete("/:id/seller", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.degradeSeller);
router.delete("/:id", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.deleteUser);
exports.default = router;
//# sourceMappingURL=user.routes.js.map