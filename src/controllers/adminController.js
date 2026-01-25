import * as adminService from "../services/adminService.js";
import { successResponse, errorResponse } from "../utils/response.js";

export const getDashboardStats = async (req, res) => {
  try {
    const stats = await adminService.getStats();
    successResponse(res, "Dashboard stats retrieved", stats);
  } catch (error) {
    errorResponse(res, error.message);
  }
};

export const getTransactions = async (req, res) => {
  try {
    const { status } = req.query;
    const transactions = await adminService.getAllTransactions(status);
    successResponse(res, "Transactions retrieved", transactions);
  } catch (error) {
    errorResponse(res, error.message);
  }
};

export const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // status: APPROVED / REJECTED

    if (!["APPROVED", "REJECTED", "PENDING"].includes(status)) {
      return errorResponse(res, "Invalid status", 400);
    }

    const updated = await adminService.updateTransactionStatus(id, status);
    successResponse(res, "Transaction status updated", updated);
  } catch (error) {
    errorResponse(res, "Transaction not found or error updating", 404);
  }
};

export const getUsers = async (req, res) => {
  try {
    const users = await adminService.getAllUsers();
    successResponse(res, "Users retrieved", users);
  } catch (error) {
    errorResponse(res, error.message);
  }
};
