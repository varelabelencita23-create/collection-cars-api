import "dotenv/config";
import app from "./src/app";
import { connectDB } from "./src/config/db";
import { connectCloudinary } from "./src/config/cloudinary";
import { seedBrands, ensureOthersBrand } from "./src/seed/brands.seed";
import { seedCategories } from "./src/services/category.service";
import { checkEmailConfigOnStartup, verifyEmailTransport } from "./src/config/email";
import User from "./src/models/User.model";

const PORT = process.env.PORT || 3000;

app.set("trust proxy", 1);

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
  app.listen(PORT, () => {
    console.log(`\nServer listening on 0.0.0.0:${PORT}`);
    console.log(`Swagger docs:  http://localhost:${PORT}/api-docs\n`);
    console.log("[Routes]");
    ROUTES.forEach((r) => console.log(" ", r));
    console.log("");
  });

  void initialize();
};

const initialize = async (): Promise<void> => {
  while (app.locals.ready !== true) {
    try {
      await connectDB();
      try {
        connectCloudinary();
      } catch (error) {
        // Cloudinary is only needed for upload endpoints. Missing image service
        // configuration must not take login, registration, or browsing offline.
        console.error("Cloudinary is unavailable; image uploads will be disabled.", error);
      }

      const migrated = await User.updateMany(
        { isVerified: { $exists: false } },
        { $set: { isVerified: true } }
      );
      if (migrated.modifiedCount > 0) {
        console.log(`[migration] ${migrated.modifiedCount} usuarios existentes marcados como verificados.`);
      }

      if (process.env.EMAIL_VERIFICATION_REQUIRED === "false") {
        const deblocked = await User.updateMany(
          { isVerified: false },
          { $set: { isVerified: true } }
        );
        if (deblocked.modifiedCount > 0) {
          console.log(`[DEV] ${deblocked.modifiedCount} usuarios con isVerified=false desbloqueados para login.`);
        }
      }

      await seedBrands();
      await ensureOthersBrand();
      await seedCategories();
      checkEmailConfigOnStartup();
      app.locals.ready = true;
      console.log("API startup complete; ready to serve requests.");
      void verifyEmailTransport();
    } catch (error) {
      console.error("API startup failed; retrying in 5 seconds.", error);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
};

start().catch((error) => {
  console.error("Unable to start HTTP server.", error);
  process.exitCode = 1;
});
