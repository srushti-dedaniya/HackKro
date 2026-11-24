import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const ENV = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || "development",
  MONGODB_URI: process.env.MONGODB_URI || "mongodb://localhost:27017/hackkro_participant_db",
  JWT_SECRET: process.env.JWT_SECRET || "hackkro_dev_jwt_secret_key_2026_super_secure",
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3000",
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || undefined,
};

if (!process.env.JWT_SECRET) {
  console.warn("⚠️ Warning: JWT_SECRET is using default development fallback.");
}
