import { Router } from "express";
import * as categoryController from "../controllers/category.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";

const router = Router();


router.get("/", categoryController.getCategories);


router.patch(
  "/reorder",
  authMiddleware,
  roleMiddleware("admin"),
  categoryController.reorderCategories
);

export default router;
