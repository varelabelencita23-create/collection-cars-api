import { Router } from "express";
import * as catalogController from "../controllers/catalog.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { sellerOrAdminMiddleware } from "../middleware/role.middleware";
import { uploadSingle } from "../middleware/upload.middleware";

const router = Router();

// Public routes
router.get("/", catalogController.getCatalogs);
router.get("/mine", authMiddleware, catalogController.getMyCatalogs);
router.get("/:id", catalogController.getCatalogById);

// Protected routes — seller or admin only
router.post(
  "/",
  authMiddleware,
  sellerOrAdminMiddleware,
  uploadSingle.single("banner"),
  catalogController.createCatalog
);

router.put(
  "/:id",
  authMiddleware,
  sellerOrAdminMiddleware,
  uploadSingle.single("banner"),
  catalogController.updateCatalog
);

router.delete(
  "/:id",
  authMiddleware,
  sellerOrAdminMiddleware,
  catalogController.deleteCatalog
);

export default router;
