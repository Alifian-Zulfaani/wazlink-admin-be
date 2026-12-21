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
      username: admin.username,
      name: admin.name,
    },
  };
};

export const getAdminProfile = async (adminId) => {
  const admin = await prisma.admin.findUnique({
    where: { id: adminId },
    select: { id: true, username: true, name: true },
  });

  if (!admin) {
    throw new AppError("Admin not found", 404);
  }

  return admin;
};

export const updateAdminProfile = async (adminId, { name, username }) => {
  const trimmedName = name?.trim();
  const trimmedUsername = username?.trim();

  if (!trimmedName || !trimmedUsername) {
    throw new AppError("Name and username are required", 400);
  }

  const existing = await prisma.admin.findFirst({
    where: {
      username: trimmedUsername,
      NOT: { id: adminId },
    },
  });

  if (existing) {
    throw new AppError("Username is already taken", 409);
  }

  return prisma.admin.update({
    where: { id: adminId },
    data: {
      name: trimmedName,
      username: trimmedUsername,
    },
    select: { id: true, username: true, name: true },
  });
};

export const changeAdminPassword = async (adminId, { currentPassword, newPassword }) => {
  if (!currentPassword || !newPassword) {
    throw new AppError("Current password and new password are required", 400);
  }

  if (newPassword.length < 6) {
    throw new AppError("New password must be at least 6 characters", 400);
  }

  const admin = await prisma.admin.findUnique({ where: { id: adminId } });
  if (!admin) {
    throw new AppError("Admin not found", 404);
  }

  const isMatch = await bcrypt.compare(currentPassword, admin.password);
  if (!isMatch) {
    throw new AppError("Current password is incorrect", 401);
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await prisma.admin.update({
    where: { id: adminId },
    data: { password: hashedPassword },
  });
};
