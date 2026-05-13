import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { Error as MongooseError } from "mongoose";
import { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";

const isDev = process.env.NODE_ENV !== "production";

/**
 * 404 handler — must be registered after all routes.
 */
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
};

/**
 * Global error handler — must be registered last in app.ts (4 params so Express
 * recognises it as an error-handling middleware).
 *
 * Handles:
 *  - Mongoose CastError      → 400
 *  - Mongoose ValidationError → 400
 *  - Mongoose duplicate key   → 409
 *  - JWT invalid/expired      → 401
 *  - Generic / unknown        → 500 (or err.statusCode if present)
 *
 * Stack trace is only included when NODE_ENV !== 'production'.
 */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Mongoose: invalid ObjectId or type cast failure
  if (err instanceof MongooseError.CastError) {
    res.status(400).json({
      success: false,
      message: `Invalid value for field '${err.path}': ${err.value}`,
      ...(isDev && { stack: (err as Error).stack }),
    });
    return;
  }

  // Mongoose: schema validation failure
  if (err instanceof MongooseError.ValidationError) {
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

  // Mongoose: duplicate key (e.g. unique email)
  if ((err as { code?: number })?.code === 11000) {
    const keyValue = (err as { keyValue?: Record<string, unknown> })?.keyValue;
    const field = keyValue ? Object.keys(keyValue)[0] : "field";
    res.status(409).json({
      success: false,
      message: `A record with that ${field} already exists`,
      ...(isDev && { stack: (err as Error).stack }),
    });
    return;
  }

  // Multer: file upload constraint violation
  if (err instanceof multer.MulterError) {
    const messages: Record<string, string> = {
      LIMIT_FILE_SIZE: "La imagen supera el límite de 5MB",
      LIMIT_FILE_COUNT: "Máximo 3 fotos por producto",
      LIMIT_UNEXPECTED_FILE: `Campo de archivo inesperado: ${(err as multer.MulterError).field ?? "unknown"}`,
    };
    res.status(400).json({
      success: false,
      message: messages[err.code] ?? err.message,
    });
    return;
  }

  // Multer: invalid file type (thrown from fileFilter)
  if (err instanceof Error && err.message === "Only image files are allowed") {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  // JWT: token expired
  if (err instanceof TokenExpiredError) {
    res.status(401).json({
      success: false,
      message: "Token expired",
      ...(isDev && { stack: err.stack }),
    });
    return;
  }

  // JWT: malformed or invalid signature
  if (err instanceof JsonWebTokenError) {
    res.status(401).json({
      success: false,
      message: "Invalid token",
      ...(isDev && { stack: err.stack }),
    });
    return;
  }

  // Generic error — use err.statusCode if available, otherwise 500
  const statusCode = (err as { statusCode?: number })?.statusCode ?? 500;
  const message =
    err instanceof Error ? err.message : "An unexpected error occurred";

  res.status(statusCode).json({
    success: false,
    message,
    ...(isDev && { stack: err instanceof Error ? err.stack : undefined }),
  });
};
