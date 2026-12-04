require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const pool = require("./db");
const authRoutes = require("./routes/auth");
const { authenticateToken, requireRole } = require("./middleware/auth");

const app = express();
const port = Number(process.env.PORT) || 4000;

if (!process.env.JWT_ACCESS_SECRET || Buffer.byteLength(process.env.JWT_ACCESS_SECRET) < 32) {
  throw new Error("JWT_ACCESS_SECRET must be configured and contain at least 32 bytes.");
}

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
  } catch (_error) {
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

app.get("/api/admin/check", authenticateToken, requireRole("admin", "super_admin"), (_req, res) => {
  res.json({ success: true, message: "Admin access granted." });
});

app.use((error, _req, res, _next) => {
  console.error("API request failed:", error.message);
  res.status(500).json({ success: false, message: "Internal server error." });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Endpoint not found." });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`K-Play API listening on port ${port}`);
});
