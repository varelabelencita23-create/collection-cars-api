import { Router } from "express";
import * as sellerController from "../controllers/seller.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";
import { uploadMultiple } from "../middleware/upload.middleware";

const router = Router();

router.post(
  "/",
  authMiddleware,
  roleMiddleware("buyer"),
  uploadMultiple.fields([
    { name: "idDocument", maxCount: 1 },
    { name: "productPhoto1", maxCount: 1 },
    { name: "productPhoto2", maxCount: 1 },
  ]),
  sellerController.createSellerRequest
);


router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.getAllRequests
);


router.put(
  "/:id/approve",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.approveRequest
);


router.put(
  "/:id/reject",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.rejectRequest
);

router.patch(
  "/:id/pause",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.pauseSeller
);

router.patch(
  "/:id/reactivate",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.reactivateSeller
);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  sellerController.deleteSeller
);

export default router;
