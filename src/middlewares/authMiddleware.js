import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { errorResponse } from "../utils/response.js";

export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return errorResponse(res, "Access denied", 401);
  }

  jwt.verify(token, env.jwtSecret, (err, user) => {
    if (err) {
      return errorResponse(res, "Invalid token", 403);
    }
    req.user = user;
    next();
  });
};
