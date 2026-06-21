import { Router } from "express";
import * as productController from "../controllers/product.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware, sellerOrAdminMiddleware } from "../middleware/role.middleware";
import { uploadMultiple } from "../middleware/upload.middleware";

const router = Router();

router.get("/", productController.getProducts);


router.get("/categories", productController.getCategories);

router.get("/mine", authMiddleware, productController.getMyProducts);

router.patch(
  "/reorder",
  authMiddleware,
  sellerOrAdminMiddleware,
  productController.reorderProducts
);
router.patch(
    "/:id/toggle-visibility",
    authMiddleware,
    sellerOrAdminMiddleware,
    productController.toggleProductVisibility
);

router.get("/count", authMiddleware, roleMiddleware("admin"), productController.getProductCount);

router.get("/similar/:id", productController.getSimilarProducts);

router.get("/:id", productController.getProductById);


router.post(
  "/",
  authMiddleware,
  sellerOrAdminMiddleware,
  uploadMultiple.array("images", 3),
  productController.createProduct
);


router.put(
  "/:id",
  authMiddleware,
  sellerOrAdminMiddleware,
  uploadMultiple.array("images", 3),
  productController.updateProduct
);


router.delete(
  "/:id",
  authMiddleware,
  sellerOrAdminMiddleware,
  productController.deleteProduct
);

export default router;
