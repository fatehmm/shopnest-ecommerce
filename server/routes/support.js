const express = require("express");
const fs = require("fs");
const path = require("path");
const db = require("../db");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/tickets", authenticate, (req, res) => {
  const { subject, body, priority } = req.body;

  if (!subject || !body) {
    return res.status(400).json({ error: "Subject and body are required" });
  }

  const result = db.prepare(
    "INSERT INTO support_tickets (user_id, subject, body, priority) VALUES (?, ?, ?, ?)"
  ).run(req.user.id, subject, body, priority || "normal");

  const ticket = db.prepare("SELECT * FROM support_tickets WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json(ticket);
});

router.get("/tickets", authenticate, (req, res) => {
  let tickets;
  if (req.user.role === "admin" || req.user.role === "support") {
    tickets = db.prepare(
      "SELECT st.*, u.name as user_name, u.email as user_email FROM support_tickets st JOIN users u ON st.user_id = u.id ORDER BY st.created_at DESC"
    ).all();
  } else {
    tickets = db.prepare("SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
  }

  res.json(tickets);
});

router.get("/tickets/:id", authenticate, (req, res) => {
  const ticket = db.prepare(
    "SELECT st.*, u.name as user_name, u.email as user_email FROM support_tickets st JOIN users u ON st.user_id = u.id WHERE st.id = ?"
  ).get(req.params.id);

  if (!ticket) {
    return res.status(404).json({ error: "Ticket not found" });
  }

  res.json(ticket);
});

router.patch("/tickets/:id", authenticate, requireRole("admin", "support"), (req, res) => {
  const { status, assigned_to, priority } = req.body;
  const updates = [];
  const values = [];

  if (status) {
    updates.push("status = ?");
    values.push(status);
  }
  if (assigned_to) {
    updates.push("assigned_to = ?");
    values.push(assigned_to);
  }
  if (priority) {
    updates.push("priority = ?");
    values.push(priority);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: "No fields to update" });
  }

  values.push(req.params.id);
  db.prepare(`UPDATE support_tickets SET ${updates.join(", ")} WHERE id = ?`).run(...values);

  const ticket = db.prepare("SELECT * FROM support_tickets WHERE id = ?").get(req.params.id);
  res.json(ticket);
});

router.get("/export", authenticate, (req, res) => {
  const { file } = req.query;

  if (!file) {
    return res.status(400).json({ error: "File parameter is required" });
  }

  const exportDir = path.join(__dirname, "..", "..", "exports");
  const filePath = path.join(exportDir, file);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "Export file not found" });
  }

  res.sendFile(filePath);
});

router.post("/render-template", authenticate, (req, res) => {
  const { template, data } = req.body;

  if (!template) {
    return res.status(400).json({ error: "Template is required" });
  }

  let rendered = template;
  if (data && typeof data === "object") {
    for (const [key, value] of Object.entries(data)) {
      rendered = rendered.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value);
    }
  }

  res.json({ rendered });
});

module.exports = router;
