import { Router } from "express";
import * as storeController from "../controllers/store.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadSingle } from "../middleware/upload.middleware";

const router = Router();


router.get("/", storeController.getAllStores);


router.get("/me", authMiddleware, roleMiddleware("seller", "admin"), storeController.getMyStore);


router.put(
  "/me",
  authMiddleware,
  roleMiddleware("seller", "admin"),
  uploadSingle.single("banner"),
  storeController.updateMyStore
);

router.get("/:id", storeController.getStoreById);


router.post(
  "/:id/promo-image",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res, next) => {
    uploadSingle.single("image")(req, res, (err) => {
      if (err) {
        res.status(400).json({ success: false, message: err.message ?? "File upload error" });
        return;
      }
      next();
    });
  },
  storeController.setStorePromoImage
);

router.delete(
  "/:id/promo-image",
  authMiddleware,
  roleMiddleware("admin"),
  storeController.deleteStorePromoImage
);

export default router;
