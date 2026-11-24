import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { sendError } from "../utils/response";

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error("❌ Unhandled Error:", err);

  if (err instanceof ZodError) {
    const formatted = err.errors.map((e) => ({
      field: e.path.join("."),
      message: e.message,
    }));
    return sendError(res, "Validation Error", 400, formatted);
  }

  // Mongoose duplicate key error (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return sendError(res, `Duplicate entry: ${field} already exists.`, 409);
  }

  if (err.name === "CastError") {
    return sendError(res, `Invalid ID format for ${err.path}`, 400);
  }

  if (err.name === "JsonWebTokenError") {
    return sendError(res, "Invalid authentication token. Please log in again.", 401);
  }

  if (err.name === "TokenExpiredError") {
    return sendError(res, "Your session has expired. Please log in again.", 401);
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error";
  return sendError(res, message, statusCode);
}
