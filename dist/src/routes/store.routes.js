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
const storeController = __importStar(require("../controllers/store.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
router.get("/", storeController.getAllStores);
router.get("/me", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("seller", "admin"), storeController.getMyStore);
router.put("/me", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("seller", "admin"), upload_middleware_1.uploadSingle.single("banner"), storeController.updateMyStore);
router.get("/:id", storeController.getStoreById);
router.post("/:id/promo-image", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), (req, res, next) => {
    upload_middleware_1.uploadSingle.single("image")(req, res, (err) => {
        if (err) {
            res.status(400).json({ success: false, message: err.message ?? "File upload error" });
            return;
        }
        next();
    });
}, storeController.setStorePromoImage);
router.delete("/:id/promo-image", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), storeController.deleteStorePromoImage);
exports.default = router;
//# sourceMappingURL=store.routes.js.map