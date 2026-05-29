import express, { Application } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";

import authRoutes from "./routes/auth.routes";
import brandRoutes from "./routes/brand.routes";
import productRoutes from "./routes/product.routes";
import sellerRoutes from "./routes/seller.routes";
import storeRoutes from "./routes/store.routes";
import favoriteRoutes from "./routes/favorite.routes";
import userRoutes from "./routes/user.routes";
import promotionRoutes from "./routes/promotion.routes";
import ratingRoutes from "./routes/rating.routes";
import reportRoutes from "./routes/report.routes";
import suggestionRoutes from "./routes/suggestion.routes";
import catalogRoutes from "./routes/catalog.routes";
import categoryRoutes from "./routes/category.routes";
import { swaggerSpec } from "./config/swagger";
import { notFoundHandler, errorHandler } from "./middleware/error.middleware";
import { checkEmailConfigOnStartup } from "./config/email";

const app: Application = express();

checkEmailConfigOnStartup();

const isDev = process.env.NODE_ENV !== "production";

app.use(
  cors({
    origin: isDev
      ? "*"
      : (incomingOrigin, callback) => {
          const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
            .split(",")
            .map((o) => o.trim())
            .filter(Boolean);

          // Requests with no Origin header (native mobile apps) are always allowed
          if (!incomingOrigin || allowedOrigins.includes(incomingOrigin)) {
            callback(null, true);
          } else {
            callback(new Error(`Origin '${incomingOrigin}' not allowed by CORS policy`));
          }
        },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  })
);
// contentSecurityPolicy disabled so swagger UI inline scripts are not blocked
app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan("dev"));
app.use(express.json());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/api/health", (_req, res) => {
  res.status(200).json({ success: true, message: "API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/products", productRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/seller-requests", sellerRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/users", userRoutes);
app.use("/api/promotions", promotionRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/suggestions", suggestionRoutes);
app.use("/api/catalogs", catalogRoutes);
app.use("/api/categories", categoryRoutes);

// 404 — must come after all routes
app.use(notFoundHandler);

// Global error handler — must be last
app.use(errorHandler);

export default app;
