import { Router } from "express";
import * as suggestionController from "../controllers/suggestion.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";

const router = Router();

router.post("/", authMiddleware, suggestionController.createSuggestion);

router.get("/", authMiddleware, roleMiddleware("admin"), suggestionController.getSuggestions);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  suggestionController.deleteSuggestion
);

export default router;
