import express from "express";
import * as adminController from "../controllers/adminController.js";

const router = express.Router();

// Dashboard
router.get("/dashboard/stats", adminController.getDashboardStats);

// Transactions
router.get("/transactions", adminController.getTransactions);
router.patch("/transactions/:id/status", adminController.updateTransaction);

// Users
router.get("/users", adminController.getUsers);

export default router;
