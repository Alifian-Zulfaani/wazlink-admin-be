import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorMiddleware.js";
import { successResponse } from "./utils/response.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Security & Global Middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());
app.use(morgan("dev"));

// Static Uploads (e.g. http://localhost:3000/uploads/dummy-proof.jpeg)
app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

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
