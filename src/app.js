import express from "express";
import path from "path"; // Tambah ini
import { fileURLToPath } from "url"; // Tambah ini untuk ES Modules
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import apiRoutes from "./routes/api.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Allow Frontend Vue nanti
app.use(express.json());
app.use(morgan("dev")); // Logger request

// Akses via: http://localhost:3000/uploads/nama-file.jpg
app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

// Routes
app.use("/api/v1", apiRoutes);

// Health Check
app.get("/", (req, res) => {
  res.json({ message: "WazLink Admin API is running 🚀" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
