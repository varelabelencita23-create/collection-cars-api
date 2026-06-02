import { Router } from "express";
import * as favoriteController from "../controllers/favorite.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();


router.get("/", authMiddleware, favoriteController.getFavorites);


router.post("/:productId", authMiddleware, favoriteController.addFavorite);
router.delete("/:productId", authMiddleware, favoriteController.removeFavorite);

export default router;
