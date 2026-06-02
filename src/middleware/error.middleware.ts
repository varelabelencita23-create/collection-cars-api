import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { Error as MongooseError } from "mongoose";
import { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";

const isDev = process.env.NODE_ENV !== "production";


export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
};

/**
 * IMPORTANTE:
 *  - Mongoose CastError      → 400
 *  - Mongoose ValidationError → 400
 *  - Mongoose duplicate key   → 409
 *  - JWT invalid/expired      → 401
 *  - Generic / unknown        → 500 
 */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof MongooseError.CastError) {
    res.status(400).json({
      success: false,
      message: `Invalid value for field '${err.path}': ${err.value}`,
      ...(isDev && { stack: (err as Error).stack }),
    });
    return;
  }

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

  if (err instanceof Error && err.message === "Only image files are allowed") {
    res.status(400).json({ success: false, message: err.message });
    return;
  }

  if (err instanceof TokenExpiredError) {
    res.status(401).json({
      success: false,
      message: "Token expired",
      ...(isDev && { stack: err.stack }),
    });
    return;
  }

  if (err instanceof JsonWebTokenError) {
    res.status(401).json({
      success: false,
      message: "Invalid token",
      ...(isDev && { stack: err.stack }),
    });
    return;
  }

  const statusCode = (err as { statusCode?: number })?.statusCode ?? 500;
  const message =
    err instanceof Error ? err.message : "An unexpected error occurred";

  res.status(statusCode).json({
    success: false,
    message,
    ...(isDev && { stack: err instanceof Error ? err.stack : undefined }),
  });
};
