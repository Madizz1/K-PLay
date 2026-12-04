require("./config/load-env")();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const multer = require("multer");
const authRoutes = require("./routes/auth");
const uploadRoutes = require("./routes/uploads");
const { authenticateToken, requireRole } = require("./middleware/auth");
const pool = require("./db");

function createApp() {
  if (!process.env.JWT_ACCESS_SECRET || Buffer.byteLength(process.env.JWT_ACCESS_SECRET) < 32) {
    throw new Error("JWT_ACCESS_SECRET must be configured and contain at least 32 bytes.");
  }

  const app = express();
  app.use(helmet());
  app.use(cors({
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(",").map((value) => value.trim())
      : false
  }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", async (_req, res) => {
    try {
      await pool.query("SELECT 1");
      return res.status(200).json({
        success: true,
        app: "K-Play API",
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Database health check failed:", error.code || error.name);
      return res.status(503).json({
        success: false,
        app: "K-Play API",
        status: "degraded",
        database: "unavailable",
        timestamp: new Date().toISOString()
      });
    }
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/uploads", uploadRoutes);

  app.get("/api/admin/check", authenticateToken, requireRole("admin", "super_admin"), (_req, res) => {
    res.json({ success: true, message: "Admin access granted." });
  });

  app.use((req, res) => {
    res.status(404).json({ success: false, message: "Endpoint not found." });
  });

  app.use((error, _req, res, _next) => {
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      return res.status(status).json({ success: false, message: "The uploaded file is invalid or too large." });
    }
    console.error("API request failed:", error.code || error.name || "Error");
    const status = Number.isInteger(error.status) ? error.status : 500;
    const message = status < 500 ? error.message : "Internal server error.";
    return res.status(status).json({ success: false, message });
  });

  return app;
}

module.exports = createApp;
