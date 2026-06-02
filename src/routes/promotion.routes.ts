import { Router } from "express";
import * as promotionController from "../controllers/promotion.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadSingle } from "../middleware/upload.middleware";

const router = Router();

router.get("/", promotionController.getPromotions);

router.get(
  "/admin/all",
  authMiddleware,
  roleMiddleware("admin"),
  promotionController.getAdminPromotions
);

router.get("/store/:storeId", promotionController.getPromotionsByStore);


router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res, next) => {
    uploadSingle.single("image")(req, res, (err) => {
      if (err) {
        console.error("[upload] multer error:", err);
        res.status(400).json({ success: false, message: err.message ?? "File upload error" });
        return;
      }
      next();
    });
  },
  promotionController.createPromotion
);


router.patch(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  promotionController.updatePromotion
);


router.delete(
  "/store/:storeId",
  authMiddleware,
  roleMiddleware("admin"),
  promotionController.deletePromotionsByStore
);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  promotionController.deletePromotion
);

export default router;
