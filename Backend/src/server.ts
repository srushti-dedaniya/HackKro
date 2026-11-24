import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ENV } from "./config/env";
import { connectDatabase } from "./config/db";
import { seedDatabaseIfNeeded } from "./services/seed.service";
import apiRoutes from "./routes";
import { errorHandler } from "./middleware/error.middleware";

const app = express();

// Middlewares
app.use(
  cors({
    origin: [ENV.FRONTEND_URL, "http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health Check
app.get("/health", (_req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    service: "HackKro Participant Backend API",
  });
});

// Mount versioned API routes
app.use("/api/v1", apiRoutes);

// Global Error Handler
app.use(errorHandler);

// Graceful Start
async function startServer() {
  await connectDatabase();
  await seedDatabaseIfNeeded();

  const server = app.listen(ENV.PORT, () => {
    console.log(`🚀 HackKro Participant Backend listening on port ${ENV.PORT}`);
    console.log(`📡 API Base URL: http://localhost:${ENV.PORT}/api/v1`);
  });

  const shutdown = async () => {
    console.log("🛑 Gracefully shutting down backend server...");
    server.close(() => {
      console.log("Backend server closed.");
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch((err) => {
  console.error("❌ Failed to start backend server:", err);
});

export default app;
