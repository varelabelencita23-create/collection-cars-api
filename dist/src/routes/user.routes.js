"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController = __importStar(require("../controllers/user.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
router.put("/me", auth_middleware_1.authMiddleware, upload_middleware_1.uploadSingle.single("avatar"), userController.updateProfile);
router.patch("/:id", auth_middleware_1.authMiddleware, upload_middleware_1.uploadSingle.single("avatar"), userController.updateProfileById);
router.get("/sellers", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.getSellers);
router.get("/buyers", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.getBuyers);
router.get("/admins", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.getAdmins);
router.put("/:id/suspend", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.suspendUser);
router.patch("/:id/pause", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.pauseSeller);
router.patch("/:id/reactivate", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.reactivateSeller);
router.delete("/:id/seller", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.degradeSeller);
router.delete("/:id", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), userController.deleteUser);
exports.default = router;
//# sourceMappingURL=user.routes.js.map