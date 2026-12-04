const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const pool = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please try again later." }
});

function createAccessToken(user) {
  return jwt.sign(
    { email: user.email, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { subject: user.id, expiresIn: "15m", issuer: "k-play-api", audience: "k-play-client" }
  );
}

router.post("/register", authLimiter, async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const displayName = String(req.body.displayName || "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
      return res.status(400).json({ success: false, message: "A valid email is required." });
    }
    if (password.length < 10 || password.length > 72) {
      return res.status(400).json({ success: false, message: "Password must be 10–72 characters." });
    }
    if (displayName.length > 80) {
      return res.status(400).json({ success: false, message: "Display name is too long." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, $2, $3)
       RETURNING id, email, display_name, role, created_at`,
      [email, passwordHash, displayName || null]
    );
    const user = result.rows[0];
    return res.status(201).json({
      success: true,
      user,
      accessToken: createAccessToken(user),
      tokenType: "Bearer",
      expiresIn: 900
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ success: false, message: "Email is already registered." });
    }
    return next(error);
  }
});

router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const result = await pool.query(
      `SELECT id, email, password_hash, display_name, role, is_active
       FROM users WHERE email = $1 LIMIT 1`,
      [email]
    );
    const user = result.rows[0];
    if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    }

    return res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        display_name: user.display_name,
        role: user.role
      },
      accessToken: createAccessToken(user),
      tokenType: "Bearer",
      expiresIn: 900
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", authenticateToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT id, email, display_name, role, is_active, created_at FROM users WHERE id = $1",
      [req.user.id]
    );
    if (!result.rowCount || !result.rows[0].is_active) {
      return res.status(401).json({ success: false, message: "Account is unavailable." });
    }
    return res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
