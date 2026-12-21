import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import * as adminService from "../services/adminService.js";
import { AppError } from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { successResponse } from "../utils/response.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, "../../public/uploads");

export const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getStats();
  return successResponse(res, "Dashboard stats retrieved", stats);
});

export const getTransactions = asyncHandler(async (req, res) => {
  const { status } = req.validatedQuery ?? req.query;
  const transactions = await adminService.getAllTransactions(status);
  return successResponse(res, "Transactions retrieved", transactions);
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, rejectionReason } = req.body;
  const updated = await adminService.updateTransactionStatus(id, status, {
    adminId: req.user.id,
    rejectionReason,
  });
  return successResponse(res, "Transaction status updated", updated);
});

export const getUsers = asyncHandler(async (req, res) => {
  const users = await adminService.getAllUsers();
  return successResponse(res, "Users retrieved", users);
});

export const getUserDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await adminService.getUserById(id);
  return successResponse(res, "User retrieved", user);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updated = await adminService.updateUserStatus(id, status);
  return successResponse(res, "User status updated", updated);
});

export const getUploadFile = asyncHandler(async (req, res) => {
  const safeName = path.basename(req.params.filename);
  const filePath = path.join(uploadsDir, safeName);

  if (!fs.existsSync(filePath)) {
    throw new AppError("File not found", 404);
  }

  return res.sendFile(filePath);
});
