import { Router } from "express";
import * as userController from "../controllers/user.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadSingle } from "../middleware/upload.middleware";

const router = Router();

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
router.put(
  "/me",
  authMiddleware,
  uploadSingle.single("avatar"),
  userController.updateProfile
);

router.patch(
  "/:id",
  authMiddleware,
  uploadSingle.single("avatar"),
  userController.updateProfileById
);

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
router.get(
  "/sellers",
  authMiddleware,
  roleMiddleware("admin"),
  userController.getSellers
);

router.get(
  "/buyers",
  authMiddleware,
  roleMiddleware("admin"),
  userController.getBuyers
);

router.get(
  "/admins",
  authMiddleware,
  roleMiddleware("admin"),
  userController.getAdmins
);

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
router.put(
  "/:id/suspend",
  authMiddleware,
  roleMiddleware("admin"),
  userController.suspendUser
);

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
router.patch(
  "/:id/pause",
  authMiddleware,
  roleMiddleware("admin"),
  userController.pauseSeller
);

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
router.patch(
  "/:id/reactivate",
  authMiddleware,
  roleMiddleware("admin"),
  userController.reactivateSeller
);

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
router.delete(
  "/:id/seller",
  authMiddleware,
  roleMiddleware("admin"),
  userController.degradeSeller
);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  userController.deleteUser
);

export default router;
