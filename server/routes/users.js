const express = require("express");
const db = require("../db");
const { authenticate, requireRole } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.get("/profile/:id", authenticate, (req, res) => {
  const user = db.prepare(
    "SELECT id, email, name, role, avatar_url, phone, address, credit_balance, created_at FROM users WHERE id = ?"
  ).get(req.params.id);

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(user);
});

router.put("/profile", authenticate, (req, res) => {
  const updates = req.body;
  const fields = [];
  const values = [];

  for (const [key, value] of Object.entries(updates)) {
    if (key === "password") continue;
    fields.push(`${key} = ?`);
    values.push(value);
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: "No fields to update" });
  }

  fields.push("updated_at = CURRENT_TIMESTAMP");
  values.push(req.user.id);

  db.prepare(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`).run(...values);

  const user = db.prepare(
    "SELECT id, email, name, role, avatar_url, phone, address, credit_balance, created_at FROM users WHERE id = ?"
  ).get(req.user.id);

  res.json(user);
});

router.post("/avatar", authenticate, upload.single("avatar"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  const avatarUrl = `/uploads/${req.file.filename}`;
  db.prepare("UPDATE users SET avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(avatarUrl, req.user.id);

  res.json({ avatar_url: avatarUrl });
});

router.post("/transfer-credit", authenticate, (req, res) => {
  const { recipient_id, amount } = req.body;

  if (!recipient_id || !amount) {
    return res.status(400).json({ error: "Recipient and amount are required" });
  }

  const parsedAmount = parseFloat(amount);
  if (parsedAmount <= 0) {
    return res.status(400).json({ error: "Amount must be positive" });
  }

  const sender = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (sender.credit_balance < parsedAmount) {
    return res.status(400).json({ error: "Insufficient credit balance" });
  }

  const recipient = db.prepare("SELECT * FROM users WHERE id = ?").get(recipient_id);
  if (!recipient) {
    return res.status(404).json({ error: "Recipient not found" });
  }

  db.prepare("UPDATE users SET credit_balance = credit_balance - ? WHERE id = ?").run(parsedAmount, req.user.id);
  db.prepare("UPDATE users SET credit_balance = credit_balance + ? WHERE id = ?").run(parsedAmount, recipient_id);

  db.prepare("INSERT INTO audit_log (user_id, action, resource, details, ip_address) VALUES (?, ?, ?, ?, ?)").run(
    req.user.id, "credit_transfer", "users", JSON.stringify({ to: recipient_id, amount: parsedAmount }), req.ip
  );

  res.json({ message: "Transfer successful", amount: parsedAmount, recipient_id });
});

router.get("/notifications", authenticate, (req, res) => {
  const notifications = db.prepare(
    "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50"
  ).all(req.user.id);

  res.json(notifications);
});

router.patch("/notifications/:id/read", authenticate, (req, res) => {
  db.prepare("UPDATE notifications SET read = 1 WHERE id = ?").run(req.params.id);
  res.json({ message: "Notification marked as read" });
});

router.get("/wishlist", authenticate, (req, res) => {
  const items = db.prepare(
    "SELECT w.*, p.name, p.price, p.image_url, p.stock FROM wishlists w JOIN products p ON w.product_id = p.id WHERE w.user_id = ?"
  ).all(req.user.id);

  res.json(items);
});

router.post("/wishlist/:productId", authenticate, (req, res) => {
  try {
    db.prepare("INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)").run(req.user.id, req.params.productId);
    res.status(201).json({ message: "Added to wishlist" });
  } catch {
    res.status(409).json({ error: "Already in wishlist" });
  }
});

router.delete("/wishlist/:productId", authenticate, (req, res) => {
  db.prepare("DELETE FROM wishlists WHERE user_id = ? AND product_id = ?").run(req.user.id, req.params.productId);
  res.json({ message: "Removed from wishlist" });
});

module.exports = router;
