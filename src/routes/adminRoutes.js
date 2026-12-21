import express from "express";
import * as adminController from "../controllers/adminController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { uploadProofImage } from "../middlewares/uploadMiddleware.js";
import { validate } from "../middlewares/validateMiddleware.js";
import {
  createTransactionSchema,
  createUserSchema,
  filenameParamSchema,
  idParamSchema,
  transactionQuerySchema,
  transactionStatusUpdateSchema,
  updateUserSchema,
  userQuerySchema,
  userStatusUpdateSchema,
} from "../validators/adminValidator.js";

const router = express.Router();

router.use(authenticateToken);

router.get("/dashboard/stats", adminController.getDashboardStats);

router.get(
  "/transactions/export",
  validate({ query: transactionQuerySchema }),
  adminController.exportTransactions
);
router.get(
  "/transactions",
  validate({ query: transactionQuerySchema }),
  adminController.getTransactions
);
router.post(
  "/transactions",
  uploadProofImage,
  validate({ body: createTransactionSchema }),
  adminController.createTransaction
);
router.patch(
  "/transactions/:id/status",
  validate({ params: idParamSchema, body: transactionStatusUpdateSchema }),
  adminController.updateTransaction
);

router.get("/users", validate({ query: userQuerySchema }), adminController.getUsers);
router.post("/users", validate({ body: createUserSchema }), adminController.createUser);
router.get("/users/:id", validate({ params: idParamSchema }), adminController.getUserDetail);
router.patch(
  "/users/:id",
  validate({ params: idParamSchema, body: updateUserSchema }),
  adminController.updateUser
);
router.patch(
  "/users/:id/status",
  validate({ params: idParamSchema, body: userStatusUpdateSchema }),
  adminController.updateUserStatus
);
router.delete("/users/:id", validate({ params: idParamSchema }), adminController.deleteUser);

router.get(
  "/uploads/:filename",
  validate({ params: filenameParamSchema }),
  adminController.getUploadFile
);

export default router;
