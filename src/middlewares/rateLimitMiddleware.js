import { rateLimit } from "express-rate-limit";

const createAuthLimiter = (max, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 menit
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message,
      });
    },
  });

export const loginRateLimiter = createAuthLimiter(
  10,
  "Too many login attempts. Please try again in 15 minutes."
);

export const passwordRateLimiter = createAuthLimiter(
  10,
  "Too many password change attempts. Please try again in 15 minutes."
);
