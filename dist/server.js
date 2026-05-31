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
const category_service_1 = require("./src/services/category.service");
const email_1 = require("./src/config/email");
const User_model_1 = __importDefault(require("./src/models/User.model"));
const PORT = process.env.PORT || 3000;
// Trust first proxy (Railway, Render, etc.) so express-rate-limit sees the real client IP
app_1.default.set("trust proxy", 1);
const ROUTES = [
    "GET    /api/health",
    "POST   /api/auth/register",
    "POST   /api/auth/verify-email",
    "POST   /api/auth/resend-code",
    "POST   /api/auth/login",
    "POST   /api/auth/google",
    "GET    /api/auth/me",
    "POST   /api/auth/logout",
    "POST   /api/auth/refresh",
    "POST   /api/auth/forgot-password",
    "POST   /api/auth/verify-reset-code",
    "POST   /api/auth/reset-password",
    "GET    /api/brands",
    "GET    /api/brands/:id",
    "POST   /api/brands",
    "PUT    /api/brands/:id",
    "PATCH  /api/brands/reorder",
    "DELETE /api/brands/:id",
    "GET    /api/categories",
    "PATCH  /api/categories/reorder",
    "GET    /api/products",
    "GET    /api/products/categories",
    "GET    /api/products/mine",
    "PATCH  /api/products/reorder",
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
    "POST   /api/reports",
    "GET    /api/reports",
    "PATCH  /api/reports/:id/status",
    "POST   /api/suggestions",
    "GET    /api/suggestions",
];
const start = async () => {
    await (0, db_1.connectDB)();
    (0, cloudinary_1.connectCloudinary)();
    // Migrate: grant isVerified = true to all users created before email verification was introduced.
    const migrated = await User_model_1.default.updateMany({ isVerified: { $exists: false } }, { $set: { isVerified: true } });
    if (migrated.modifiedCount > 0) {
        console.log(`[migration] ✅ ${migrated.modifiedCount} usuarios existentes marcados como verificados.`);
    }
    // In dev mode (EMAIL_VERIFICATION_REQUIRED=false): unblock any users stuck with isVerified=false
    // so they can login immediately without needing the OTP flow.
    if (process.env.EMAIL_VERIFICATION_REQUIRED === "false") {
        const deblocked = await User_model_1.default.updateMany({ isVerified: false }, { $set: { isVerified: true } });
        if (deblocked.modifiedCount > 0) {
            console.log(`[DEV] ✅ ${deblocked.modifiedCount} usuarios con isVerified=false desbloqueados para login.`);
        }
    }
    await (0, brands_seed_1.seedBrands)();
    await (0, brands_seed_1.ensureOthersBrand)();
    await (0, category_service_1.seedCategories)();
    (0, email_1.checkEmailConfigOnStartup)();
    app_1.default.listen(PORT, () => {
        console.log(`\nServer running on http://localhost:${PORT}`);
        console.log(`Swagger docs:  http://localhost:${PORT}/api-docs\n`);
        console.log("[Routes]");
        ROUTES.forEach((r) => console.log(" ", r));
        console.log("");
    });
    (0, email_1.verifyEmailTransport)();
};
start().catch(console.error);
//# sourceMappingURL=server.js.map