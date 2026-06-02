import { Router } from "express";
import * as brandController from "../controllers/brand.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadMultiple } from "../middleware/upload.middleware";

const router = Router();
router.get("/", brandController.getAllBrands);


router.patch(
  "/reorder",
  authMiddleware,
  roleMiddleware("admin"),
  brandController.reorderBrands
);

router.get("/:id", brandController.getBrandById);

router.post(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  uploadMultiple.fields([
    { name: "icon", maxCount: 1 },
    { name: "promoImage", maxCount: 1 },
  ]),
  brandController.createBrand
);


router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  uploadMultiple.fields([
    { name: "icon", maxCount: 1 },
    { name: "promoImage", maxCount: 1 },
  ]),
  brandController.updateBrand
);


router.delete("/:id", authMiddleware, roleMiddleware("admin"), brandController.deleteBrand);

export default router;
