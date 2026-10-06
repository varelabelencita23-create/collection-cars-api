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
app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan("dev"));
app.use(express.json());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/api/health", (_req, res) => {
  const ready = app.locals.ready === true;
  res.status(ready ? 200 : 503).json({
    success: ready,
    status: ready ? "ready" : "starting",
    message: ready ? "API is running" : "API is waiting for its dependencies",
  });
});

// Bind HTTP traffic before slow database connections and seed work finish, so
// Railway can reach the service and report a useful not-ready health response.
app.use("/api", (_req, res, next) => {
  if (app.locals.ready === true) return next();
  res.status(503).json({ success: false, message: "API is starting. Retry shortly." });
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

app.use(notFoundHandler);

app.use(errorHandler);

export default app;
