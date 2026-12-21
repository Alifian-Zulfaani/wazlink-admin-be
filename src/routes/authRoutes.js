import express from "express";
import * as authController from "../controllers/authController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/login", authController.login);

router.get("/me", authenticateToken, authController.getMe);
router.patch("/me", authenticateToken, authController.updateMe);
router.patch("/me/password", authenticateToken, authController.updatePassword);

export default router;
