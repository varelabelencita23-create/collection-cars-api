"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const app_1 = __importDefault(require("./src/app"));
const db_1 = require("./src/config/db");
const cloudinary_1 = require("./src/config/cloudinary");
const brands_seed_1 = require("./src/seed/brands.seed");
const PORT = process.env.PORT || 3000;
const ROUTES = [
    "GET    /api/health",
    "POST   /api/auth/register",
    "POST   /api/auth/login",
    "POST   /api/auth/google",
    "GET    /api/auth/me",
    "POST   /api/auth/logout",
    "POST   /api/auth/forgot-password",
    "POST   /api/auth/reset-password",
    "GET    /api/brands",
    "GET    /api/brands/:id",
    "POST   /api/brands",
    "PUT    /api/brands/:id",
    "DELETE /api/brands/:id",
    "GET    /api/products",
    "GET    /api/products/categories",
    "GET    /api/products/:id",
    "POST   /api/products",
    "PUT    /api/products/:id",
    "DELETE /api/products/:id",
    "GET    /api/favorites",
    "POST   /api/favorites/:productId",
    "DELETE /api/favorites/:productId",
    "POST   /api/seller-requests",
    "GET    /api/seller-requests",
    "PUT    /api/seller-requests/:id/approve",
    "PUT    /api/seller-requests/:id/reject",
    "GET    /api/stores/me",
    "PUT    /api/stores/me",
    "PUT    /api/users/me",
    "GET    /api/users/sellers",
    "PUT    /api/users/:id/suspend",
    "PATCH  /api/users/:id/pause",
    "PATCH  /api/users/:id/reactivate",
    "DELETE /api/users/:id/seller",
    "DELETE /api/users/:id",
    "GET    /api/promotions",
    "GET    /api/promotions/admin/all",
    "GET    /api/promotions/store/:storeId",
    "POST   /api/promotions",
    "PATCH  /api/promotions/:id",
    "DELETE /api/promotions/:id",
    "DELETE /api/promotions/store/:storeId",
    "POST   /api/ratings",
    "GET    /api/ratings/seller/:id",
];
const start = async () => {
    await (0, db_1.connectDB)();
    (0, cloudinary_1.connectCloudinary)();
    await (0, brands_seed_1.seedBrands)();
    app_1.default.listen(PORT, () => {
        console.log(`\nServer running on http://localhost:${PORT}`);
        console.log(`Swagger docs:  http://localhost:${PORT}/api-docs\n`);
        console.log("[Routes]");
        ROUTES.forEach((r) => console.log(" ", r));
        console.log("");
    });
};
start().catch(console.error);
//# sourceMappingURL=server.js.map