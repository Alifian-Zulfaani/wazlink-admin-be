import express from "express";
import * as authController from "../controllers/authController.js";
import { authenticateToken } from "../middlewares/authMiddleware.js";
import { loginRateLimiter, passwordRateLimiter } from "../middlewares/rateLimitMiddleware.js";
import { validate } from "../middlewares/validateMiddleware.js";
import {
  changePasswordSchema,
  loginSchema,
  updateProfileSchema,
} from "../validators/authValidator.js";

const router = express.Router();

router.post("/login", loginRateLimiter, validate({ body: loginSchema }), authController.login);

router.get("/me", authenticateToken, authController.getMe);
router.patch("/me", authenticateToken, validate({ body: updateProfileSchema }), authController.updateMe);
router.patch(
  "/me/password",
  authenticateToken,
  passwordRateLimiter,
  validate({ body: changePasswordSchema }),
  authController.updatePassword
);

export default router;
