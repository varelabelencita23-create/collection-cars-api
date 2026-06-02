import { Router } from "express";
import * as userController from "../controllers/user.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadSingle } from "../middleware/upload.middleware";

const router = Router();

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


router.put(
  "/:id/suspend",
  authMiddleware,
  roleMiddleware("admin"),
  userController.suspendUser
);


router.patch(
  "/:id/pause",
  authMiddleware,
  roleMiddleware("admin"),
  userController.pauseSeller
);


router.patch(
  "/:id/reactivate",
  authMiddleware,
  roleMiddleware("admin"),
  userController.reactivateSeller
);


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
