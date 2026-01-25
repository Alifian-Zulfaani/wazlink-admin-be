import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { successResponse, errorResponse } from "../utils/response.js";

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "rahasia_negara_api"; // Harusnya di .env

export const login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const admin = await prisma.admin.findUnique({ where: { username } });

    if (!admin) {
      return errorResponse(res, "Invalid credentials", 401);
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return errorResponse(res, "Invalid credentials", 401);
    }

    // Generate Token
    const token = jwt.sign({ id: admin.id, name: admin.name }, JWT_SECRET, {
      expiresIn: "1d", // Token valid 1 hari
    });

    successResponse(res, "Login successful", {
      token,
      admin: { name: admin.name },
    });
  } catch (error) {
    errorResponse(res, error.message);
  }
};
