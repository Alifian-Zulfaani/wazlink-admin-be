import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

const signAdminToken = (admin) =>
  jwt.sign(
    {
      id: admin.id,
      name: admin.name,
      tokenVersion: admin.tokenVersion,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

export const loginAdmin = async ({ username, password }) => {
  const admin = await prisma.admin.findUnique({ where: { username } });
  if (!admin) {
    throw new AppError("Invalid credentials", 401);
  }

  const isMatch = await bcrypt.compare(password, admin.password);
  if (!isMatch) {
    throw new AppError("Invalid credentials", 401);
  }

  const token = signAdminToken(admin);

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
  const existing = await prisma.admin.findFirst({
    where: {
      username,
      NOT: { id: adminId },
    },
  });

  if (existing) {
    throw new AppError("Username is already taken", 409);
  }

  return prisma.admin.update({
    where: { id: adminId },
    data: { name, username },
    select: { id: true, username: true, name: true },
  });
};

export const changeAdminPassword = async (adminId, { currentPassword, newPassword }) => {
  const admin = await prisma.admin.findUnique({ where: { id: adminId } });
  if (!admin) {
    throw new AppError("Admin not found", 404);
  }

  const isMatch = await bcrypt.compare(currentPassword, admin.password);
  if (!isMatch) {
    throw new AppError("Current password is incorrect", 401);
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  const updatedAdmin = await prisma.admin.update({
    where: { id: adminId },
    data: {
      password: hashedPassword,
      tokenVersion: { increment: 1 },
    },
    select: { id: true, name: true, username: true, tokenVersion: true },
  });

  const token = signAdminToken(updatedAdmin);
  return { token };
};
