import { errorResponse } from "../utils/response.js";

export const notFoundHandler = (req, res) => {
  return errorResponse(res, `Route ${req.originalUrl} not found`, 404);
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Prisma record not found
  if (err?.code === "P2025") {
    return errorResponse(res, "Resource not found", 404);
  }

  // Prisma unique constraint violation
  if (err?.code === "P2002") {
    return errorResponse(res, "Resource already exists", 409);
  }

  const statusCode = err?.statusCode || 500;
  const message = err?.message || "Internal server error";

  if (statusCode >= 500) {
    console.error("[Server Error]", err);
  }

  return errorResponse(res, message, statusCode);
};
