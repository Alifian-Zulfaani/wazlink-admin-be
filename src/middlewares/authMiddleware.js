import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { errorResponse } from "../utils/response.js";

export const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return errorResponse(res, "Access denied", 401);
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const admin = await prisma.admin.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, username: true, tokenVersion: true },
    });

    if (!admin || (decoded.tokenVersion ?? 0) !== admin.tokenVersion) {
      return errorResponse(res, "Session expired, please login again", 401);
    }

    req.user = admin;
    return next();
  } catch {
    return errorResponse(res, "Invalid token", 403);
  }
};
