import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

export const loginAdmin = async ({ username, password }) => {
  if (!username || !password) {
    throw new AppError("Username and password are required", 400);
  }

  const admin = await prisma.admin.findUnique({ where: { username } });
  if (!admin) {
    throw new AppError("Invalid credentials", 401);
  }

  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    throw new AppError("Invalid credentials", 401);
  }

  const token = jwt.sign({ id: admin.id, name: admin.name }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

  return {
    token,
    admin: {
      id: admin.id,
      name: admin.name,
    },
  };
};
