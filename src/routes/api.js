import express from "express";
import * as adminController from "../controllers/adminController.js";
import * as authController from "../controllers/authController.js"; // Import baru
import { authenticateToken } from "../middlewares/authMiddleware.js"; // Import baru

const router = express.Router();

// Public Route
router.post("/auth/login", authController.login);

// Protected Routes (Harus Login)
router.use(authenticateToken); // Semua route di bawah baris ini butuh token

router.get("/dashboard/stats", adminController.getDashboardStats);
router.get("/transactions", adminController.getTransactions);
router.patch("/transactions/:id/status", adminController.updateTransaction);
router.get("/users", adminController.getUsers);

export default router;
