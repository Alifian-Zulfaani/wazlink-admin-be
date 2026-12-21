import * as adminService from "../services/adminService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { successResponse } from "../utils/response.js";

export const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getStats();
  return successResponse(res, "Dashboard stats retrieved", stats);
});

export const getTransactions = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const transactions = await adminService.getAllTransactions(status);
  return successResponse(res, "Transactions retrieved", transactions);
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body ?? {};
  const updated = await adminService.updateTransactionStatus(id, status);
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
  const { status } = req.body ?? {};
  const updated = await adminService.updateUserStatus(id, status);
  return successResponse(res, "User status updated", updated);
});
