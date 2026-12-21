import "dotenv/config";

const nodeEnv = process.env.NODE_ENV || "development";
const jwtSecret = process.env.JWT_SECRET;

const INSECURE_DEFAULTS = new Set([
  "rahasia_negara_api",
  "change_this_secret_in_production",
]);

if (nodeEnv === "production" && (!jwtSecret || INSECURE_DEFAULTS.has(jwtSecret))) {
  throw new Error(
    "FATAL: JWT_SECRET environment variable must be set to a strong secret in production."
  );
}

if (!jwtSecret) {
  console.warn(
    "[Config Warning] JWT_SECRET is not set. Using ephemeral development fallback secret."
  );
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: jwtSecret || "dev_only_fallback_secret_wazlink",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  monthlyTarget: Number(process.env.MONTHLY_TARGET) || 2000000,
};
