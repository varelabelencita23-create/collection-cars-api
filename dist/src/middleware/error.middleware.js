"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.notFoundHandler = void 0;
const multer_1 = __importDefault(require("multer"));
const mongoose_1 = require("mongoose");
const jsonwebtoken_1 = require("jsonwebtoken");
const isDev = process.env.NODE_ENV !== "production";
const notFoundHandler = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found`,
    });
};
exports.notFoundHandler = notFoundHandler;
/**
 * IMPORTANTE:
 *  - Mongoose CastError      → 400
 *  - Mongoose ValidationError → 400
 *  - Mongoose duplicate key   → 409
 *  - JWT invalid/expired      → 401
 *  - Generic / unknown        → 500
 */
const errorHandler = (err, _req, res, _next) => {
    if (err instanceof mongoose_1.Error.CastError) {
        res.status(400).json({
            success: false,
            message: `Invalid value for field '${err.path}': ${err.value}`,
            ...(isDev && { stack: err.stack }),
        });
        return;
    }
    if (err instanceof mongoose_1.Error.ValidationError) {
        const message = Object.values(err.errors)
            .map((e) => e.message)
            .join(", ");
        res.status(400).json({
            success: false,
            message,
            ...(isDev && { stack: err.stack }),
        });
        return;
    }
    if (err?.code === 11000) {
        const keyValue = err?.keyValue;
        const field = keyValue ? Object.keys(keyValue)[0] : "field";
        res.status(409).json({
            success: false,
            message: `A record with that ${field} already exists`,
            ...(isDev && { stack: err.stack }),
        });
        return;
    }
    if (err instanceof multer_1.default.MulterError) {
        const messages = {
            LIMIT_FILE_SIZE: "La imagen supera el límite de 5MB",
            LIMIT_FILE_COUNT: "Máximo 3 fotos por producto",
            LIMIT_UNEXPECTED_FILE: `Campo de archivo inesperado: ${err.field ?? "unknown"}`,
        };
        res.status(400).json({
            success: false,
            message: messages[err.code] ?? err.message,
        });
        return;
    }
    if (err instanceof Error && err.message === "Only image files are allowed") {
        res.status(400).json({ success: false, message: err.message });
        return;
    }
    if (err instanceof jsonwebtoken_1.TokenExpiredError) {
        res.status(401).json({
            success: false,
            message: "Token expired",
            ...(isDev && { stack: err.stack }),
        });
        return;
    }
    if (err instanceof jsonwebtoken_1.JsonWebTokenError) {
        res.status(401).json({
            success: false,
            message: "Invalid token",
            ...(isDev && { stack: err.stack }),
        });
        return;
    }
    const statusCode = err?.statusCode ?? 500;
    const message = err instanceof Error ? err.message : "An unexpected error occurred";
    res.status(statusCode).json({
        success: false,
        message,
        ...(isDev && { stack: err instanceof Error ? err.stack : undefined }),
    });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=error.middleware.js.map