import express from "express";
import * as adminController from "../controllers/adminController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken);

router.get("/dashboard/stats", adminController.getDashboardStats);
router.get("/transactions", adminController.getTransactions);
router.patch("/transactions/:id/status", adminController.updateTransaction);
router.get("/users", adminController.getUsers);
router.get("/users/:id", adminController.getUserDetail);
router.patch("/users/:id/status", adminController.updateUserStatus);

export default router;
