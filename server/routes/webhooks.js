const express = require("express");
const crypto = require("crypto");
const fetch = require("node-fetch");
const db = require("../db");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, (req, res) => {
  const webhooks = db.prepare("SELECT * FROM webhooks WHERE user_id = ?").all(req.user.id);
  res.json(webhooks);
});

router.post("/", authenticate, (req, res) => {
  const { url, event_type } = req.body;

  if (!url || !event_type) {
    return res.status(400).json({ error: "URL and event_type are required" });
  }

  const validEvents = ["order.created", "order.updated", "product.created", "review.created"];
  if (!validEvents.includes(event_type)) {
    return res.status(400).json({ error: "Invalid event type" });
  }

  const secret = crypto.randomBytes(16).toString("hex");

  const result = db.prepare(
    "INSERT INTO webhooks (user_id, url, event_type, secret) VALUES (?, ?, ?, ?)"
  ).run(req.user.id, url, event_type, secret);

  const webhook = db.prepare("SELECT * FROM webhooks WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json(webhook);
});

router.post("/test/:id", authenticate, async (req, res) => {
  const webhook = db.prepare("SELECT * FROM webhooks WHERE id = ?").get(req.params.id);

  if (!webhook) {
    return res.status(404).json({ error: "Webhook not found" });
  }

  const testPayload = {
    event: webhook.event_type,
    data: { test: true, timestamp: new Date().toISOString() },
  };

  try {
    const signature = crypto
      .createHmac("sha256", webhook.secret)
      .update(JSON.stringify(testPayload))
      .digest("hex");

    const response = await fetch(webhook.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Signature": signature,
      },
      body: JSON.stringify(testPayload),
      timeout: 10000,
    });

    res.json({
      status: response.status,
      statusText: response.statusText,
      body: await response.text(),
    });
  } catch (err) {
    res.status(502).json({ error: "Webhook delivery failed", details: err.message });
  }
});

router.delete("/:id", authenticate, (req, res) => {
  const webhook = db.prepare("SELECT * FROM webhooks WHERE id = ? AND user_id = ?").get(req.params.id, req.user.id);

  if (!webhook) {
    return res.status(404).json({ error: "Webhook not found" });
  }

  db.prepare("DELETE FROM webhooks WHERE id = ?").run(req.params.id);
  res.json({ message: "Webhook deleted" });
});

module.exports = router;
