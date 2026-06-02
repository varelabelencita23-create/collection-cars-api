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
const productController = __importStar(require("../controllers/product.controller"));
const auth_middleware_1 = require("../middleware/auth.middleware");
const role_middleware_1 = require("../middleware/role.middleware");
const upload_middleware_1 = require("../middleware/upload.middleware");
const router = (0, express_1.Router)();
router.get("/", productController.getProducts);
router.get("/categories", productController.getCategories);
router.get("/mine", auth_middleware_1.authMiddleware, productController.getMyProducts);
router.patch("/reorder", auth_middleware_1.authMiddleware, role_middleware_1.sellerOrAdminMiddleware, productController.reorderProducts);
router.get("/count", auth_middleware_1.authMiddleware, (0, role_middleware_1.roleMiddleware)("admin"), productController.getProductCount);
router.get("/similar/:id", productController.getSimilarProducts);
router.get("/:id", productController.getProductById);
router.post("/", auth_middleware_1.authMiddleware, role_middleware_1.sellerOrAdminMiddleware, upload_middleware_1.uploadMultiple.array("images", 3), productController.createProduct);
router.put("/:id", auth_middleware_1.authMiddleware, role_middleware_1.sellerOrAdminMiddleware, upload_middleware_1.uploadMultiple.array("images", 3), productController.updateProduct);
router.delete("/:id", auth_middleware_1.authMiddleware, role_middleware_1.sellerOrAdminMiddleware, productController.deleteProduct);
exports.default = router;
//# sourceMappingURL=product.routes.js.map