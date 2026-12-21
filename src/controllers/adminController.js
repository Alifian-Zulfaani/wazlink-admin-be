import fs from "fs";
import path from "path";
import * as adminService from "../services/adminService.js";
import { uploadsDir } from "../middlewares/uploadMiddleware.js";
import { AppError } from "../utils/appError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { successResponse } from "../utils/response.js";

export const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getStats();
  return successResponse(res, "Dashboard stats retrieved", stats);
});

export const getTransactions = asyncHandler(async (req, res) => {
  const query = req.validatedQuery ?? req.query;
  const result = await adminService.getTransactionsPaginated(query);
  return successResponse(res, "Transactions retrieved", result);
});

export const exportTransactions = asyncHandler(async (req, res) => {
  const query = req.validatedQuery ?? req.query;
  const csv = await adminService.exportTransactionsCsv(query);
  const dateStamp = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="wazlink-transactions-${dateStamp}.csv"`
  );
  return res.status(200).send(csv);
});

export const createTransaction = asyncHandler(async (req, res) => {
  const { userId, amount } = req.body;
  const proofImage = req.file?.filename ?? null;
  const created = await adminService.createTransaction({ userId, amount, proofImage });
  return successResponse(res, "Transaction created", created, 201);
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
  const query = req.validatedQuery ?? req.query;
  const result = await adminService.getUsersPaginated(query);
  return successResponse(res, "Users retrieved", result);
});

export const getUserDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await adminService.getUserById(id);
  return successResponse(res, "User retrieved", user);
});

export const createUser = asyncHandler(async (req, res) => {
  const created = await adminService.createUser(req.body);
  return successResponse(res, "User created", created, 201);
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const updated = await adminService.updateUser(id, req.body);
  return successResponse(res, "User updated", updated);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updated = await adminService.updateUserStatus(id, status);
  return successResponse(res, "User status updated", updated);
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await adminService.deleteUser(id);
  return successResponse(res, "User deleted");
});

export const getUploadFile = asyncHandler(async (req, res) => {
  const safeName = path.basename(req.params.filename);
  const filePath = path.join(uploadsDir, safeName);

  if (!fs.existsSync(filePath)) {
    throw new AppError("File not found", 404);
  }

  return res.sendFile(filePath);
});
