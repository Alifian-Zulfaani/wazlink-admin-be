import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorMiddleware.js";
import { successResponse } from "./utils/response.js";

const app = express();

const corsOrigins = env.corsOrigin
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Security & Global Middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(morgan("dev"));

// Health Check
app.get("/", (req, res) => {
  return successResponse(res, "WazLink Admin API is running");
});

// API Routes
app.use("/api/v1", apiRoutes);

// Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
});
