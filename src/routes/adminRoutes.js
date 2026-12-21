import express from "express";
import * as adminController from "../controllers/adminController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { validate } from "../middlewares/validateMiddleware.js";
import {
  filenameParamSchema,
  idParamSchema,
  transactionQuerySchema,
  transactionStatusUpdateSchema,
  userStatusUpdateSchema,
} from "../validators/adminValidator.js";

const router = express.Router();

router.use(authenticateToken);

router.get("/dashboard/stats", adminController.getDashboardStats);
router.get(
  "/transactions",
  validate({ query: transactionQuerySchema }),
  adminController.getTransactions
);
router.patch(
  "/transactions/:id/status",
  validate({ params: idParamSchema, body: transactionStatusUpdateSchema }),
  adminController.updateTransaction
);
router.get("/users", adminController.getUsers);
router.get("/users/:id", validate({ params: idParamSchema }), adminController.getUserDetail);
router.patch(
  "/users/:id/status",
  validate({ params: idParamSchema, body: userStatusUpdateSchema }),
  adminController.updateUserStatus
);
router.get(
  "/uploads/:filename",
  validate({ params: filenameParamSchema }),
  adminController.getUploadFile
);

export default router;
