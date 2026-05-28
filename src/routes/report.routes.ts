import { Router } from "express";
import * as reportController from "../controllers/report.controller";
import { authMiddleware } from "../middleware/auth.middleware";
import { roleMiddleware } from "../middleware/role.middleware";

const router = Router();

router.post("/", authMiddleware, reportController.createReport);

router.get("/", authMiddleware, roleMiddleware("admin"), reportController.getReports);

router.patch(
  "/:id/status",
  authMiddleware,
  roleMiddleware("admin"),
  reportController.updateReportStatus
);

router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  reportController.deleteReport
);

export default router;
