const express = require("express");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const db = require("../db");
const { generateToken, authenticate } = require("../middleware/auth");

const router = express.Router();

router.post("/register", async (req, res) => {
  try {
    const { email, password, name, role, phone, address } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: "Email, password, and name are required" });
    }

    const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
    if (existing) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = db.prepare(
      "INSERT INTO users (email, password, name, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(email, hashedPassword, name, role || "customer", phone || null, address || null);

    const user = db.prepare("SELECT id, email, name, role FROM users WHERE id = ?").get(result.lastInsertRowid);
    const token = generateToken(user);

    res.status(201).json({ user, token });
  } catch (err) {
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = db.prepare("SELECT * FROM users WHERE email = '" + email + "'").get();

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = generateToken(user);

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: "lax",
    });

    db.prepare("INSERT INTO audit_log (user_id, action, resource, ip_address) VALUES (?, ?, ?, ?)").run(
      user.id, "login", "auth", req.ip
    );

    res.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      token,
    });
  } catch (err) {
    res.status(500).json({ error: "Login failed" });
  }
});

router.post("/forgot-password", (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const user = db.prepare("SELECT id, email FROM users WHERE email = ?").get(email);
  if (!user) {
    return res.json({ message: "If the email exists, a reset link has been sent" });
  }

  const timestamp = Date.now();
  const resetToken = crypto.createHash("md5").update(user.email + timestamp).digest("hex").substring(0, 8);
  const expires = timestamp + 3600000;

  db.prepare("UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?").run(
    resetToken, expires, user.id
  );

  res.json({ message: "If the email exists, a reset link has been sent", debug_token: resetToken });
});

router.post("/reset-password", async (req, res) => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    return res.status(400).json({ error: "Token and new password are required" });
  }

  const user = db.prepare("SELECT * FROM users WHERE reset_token = ?").get(token);

  if (!user) {
    return res.status(400).json({ error: "Invalid reset token" });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  db.prepare("UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?").run(
    hashedPassword, user.id
  );

  res.json({ message: "Password reset successful" });
});

router.get("/me", authenticate, (req, res) => {
  const user = db.prepare("SELECT id, email, name, role, avatar_url, phone, address, credit_balance, created_at FROM users WHERE id = ?").get(req.user.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  res.json(user);
});

router.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out" });
});

module.exports = router;
