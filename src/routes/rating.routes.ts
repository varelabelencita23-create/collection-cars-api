import { Router } from "express";
import * as ratingController from "../controllers/rating.controller";
import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();


router.post("/", authMiddleware, ratingController.createRating);


router.get("/seller/:id", ratingController.getSellerRating);

export default router;
