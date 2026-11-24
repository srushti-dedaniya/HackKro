import mongoose from "mongoose";
import dns from "dns";
import { ENV } from "./env";

// Windows DNS resolution fix (same as official HackKro lib/mongoose.ts)
try {
  dns.setDefaultResultOrder?.("ipv4first");
  dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
} catch {
  // Ignored in environments where DNS modification is restricted
}

export async function connectDatabase(): Promise<typeof mongoose> {
  try {
    const conn = await mongoose.connect(ENV.MONGODB_URI, {
      bufferCommands: false,
    });
    console.log(`✅ MongoDB Connected successfully to database: ${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error);
    process.exit(1);
  }
}

mongoose.connection.on("error", (err) => {
  console.error("❌ Mongoose runtime error:", err);
});

mongoose.connection.on("disconnected", () => {
  console.warn("⚠️ Mongoose disconnected from MongoDB.");
});
