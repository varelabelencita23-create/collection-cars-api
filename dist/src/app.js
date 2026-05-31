"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const brand_routes_1 = __importDefault(require("./routes/brand.routes"));
const product_routes_1 = __importDefault(require("./routes/product.routes"));
const seller_routes_1 = __importDefault(require("./routes/seller.routes"));
const store_routes_1 = __importDefault(require("./routes/store.routes"));
const favorite_routes_1 = __importDefault(require("./routes/favorite.routes"));
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const promotion_routes_1 = __importDefault(require("./routes/promotion.routes"));
const rating_routes_1 = __importDefault(require("./routes/rating.routes"));
const report_routes_1 = __importDefault(require("./routes/report.routes"));
const suggestion_routes_1 = __importDefault(require("./routes/suggestion.routes"));
const catalog_routes_1 = __importDefault(require("./routes/catalog.routes"));
const category_routes_1 = __importDefault(require("./routes/category.routes"));
const swagger_1 = require("./config/swagger");
const error_middleware_1 = require("./middleware/error.middleware");
const email_1 = require("./config/email");
const app = (0, express_1.default)();
(0, email_1.checkEmailConfigOnStartup)();
const isDev = process.env.NODE_ENV !== "production";
app.use((0, cors_1.default)({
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
            }
            else {
                callback(new Error(`Origin '${incomingOrigin}' not allowed by CORS policy`));
            }
        },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
}));
// contentSecurityPolicy disabled so swagger UI inline scripts are not blocked
app.use((0, helmet_1.default)({ contentSecurityPolicy: false }));
app.use((0, morgan_1.default)("dev"));
app.use(express_1.default.json());
app.use("/api-docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_1.swaggerSpec));
app.get("/api/health", (_req, res) => {
    res.status(200).json({ success: true, message: "API is running" });
});
app.use("/api/auth", auth_routes_1.default);
app.use("/api/brands", brand_routes_1.default);
app.use("/api/products", product_routes_1.default);
app.use("/api/favorites", favorite_routes_1.default);
app.use("/api/seller-requests", seller_routes_1.default);
app.use("/api/stores", store_routes_1.default);
app.use("/api/users", user_routes_1.default);
app.use("/api/promotions", promotion_routes_1.default);
app.use("/api/ratings", rating_routes_1.default);
app.use("/api/reports", report_routes_1.default);
app.use("/api/suggestions", suggestion_routes_1.default);
app.use("/api/catalogs", catalog_routes_1.default);
app.use("/api/categories", category_routes_1.default);
// 404 — must come after all routes
app.use(error_middleware_1.notFoundHandler);
// Global error handler — must be last
app.use(error_middleware_1.errorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map