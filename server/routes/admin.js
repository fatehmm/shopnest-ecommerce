const express = require("express");
const db = require("../db");
const fetch = require("node-fetch");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/users", authenticate, requireRole("admin"), (req, res) => {
  const { search, role, page = 1, limit = 50 } = req.query;
  const offset = (page - 1) * limit;

  let query = "SELECT id, email, name, role, credit_balance, created_at FROM users WHERE 1=1";
  const params = [];

  if (search) {
    query += ` AND (name LIKE '%${search}%' OR email LIKE '%${search}%')`;
  }

  if (role) {
    query += " AND role = ?";
    params.push(role);
  }

  query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
  params.push(parseInt(limit), parseInt(offset));

  const users = db.prepare(query).all(...params);
  res.json(users);
});

router.put("/users/:id/role", authenticate, requireRole("admin"), (req, res) => {
  const { role } = req.body;
  const validRoles = ["customer", "seller", "admin", "support"];

  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: "Invalid role" });
  }

  db.prepare("UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(role, req.params.id);

  db.prepare("INSERT INTO audit_log (user_id, action, resource, details) VALUES (?, ?, ?, ?)").run(
    req.user.id, "role_change", "users", JSON.stringify({ target_user: req.params.id, new_role: role })
  );

  res.json({ message: "Role updated", user_id: req.params.id, role });
});

router.get("/orders", authenticate, requireRole("admin", "support"), (req, res) => {
  const { status, user_id, page = 1, limit = 50 } = req.query;
  const offset = (page - 1) * limit;

  let query = "SELECT o.*, u.name as customer_name, u.email as customer_email FROM orders o JOIN users u ON o.user_id = u.id WHERE 1=1";
  const params = [];

  if (status) {
    query += " AND o.status = ?";
    params.push(status);
  }
  if (user_id) {
    query += " AND o.user_id = ?";
    params.push(user_id);
  }

  query += " ORDER BY o.created_at DESC LIMIT ? OFFSET ?";
  params.push(parseInt(limit), parseInt(offset));

  const orders = db.prepare(query).all(...params);
  res.json(orders);
});

router.patch("/orders/:id/status", authenticate, requireRole("admin", "support"), (req, res) => {
  const { status, tracking_number } = req.body;
  const validStatuses = ["pending", "processing", "shipped", "delivered", "cancelled", "refunded"];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  const updates = ["status = ?"];
  const values = [status];

  if (tracking_number) {
    updates.push("tracking_number = ?");
    values.push(tracking_number);
  }

  values.push(req.params.id);
  db.prepare(`UPDATE orders SET ${updates.join(", ")} WHERE id = ?`).run(...values);

  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);

  if (order) {
    db.prepare("INSERT INTO notifications (user_id, message, link) VALUES (?, ?, ?)").run(
      order.user_id,
      `Your order #${order.id} status has been updated to: ${status}`,
      `/orders/${order.id}`
    );
  }

  res.json({ message: "Order status updated", order_id: req.params.id, status });
});

router.get("/stats", authenticate, requireRole("admin"), (req, res) => {
  const totalUsers = db.prepare("SELECT COUNT(*) as count FROM users").get();
  const totalOrders = db.prepare("SELECT COUNT(*) as count FROM orders").get();
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(total), 0) as sum FROM orders WHERE status != 'cancelled'").get();
  const totalProducts = db.prepare("SELECT COUNT(*) as count FROM products").get();

  const recentOrders = db.prepare(
    "SELECT o.*, u.name as customer_name FROM orders o JOIN users u ON o.user_id = u.id ORDER BY o.created_at DESC LIMIT 10"
  ).all();

  res.json({
    users: totalUsers.count,
    orders: totalOrders.count,
    revenue: totalRevenue.sum,
    products: totalProducts.count,
    recent_orders: recentOrders,
  });
});

router.post("/import-products", authenticate, requireRole("admin"), async (req, res) => {
  const { source_url } = req.body;

  if (!source_url) {
    return res.status(400).json({ error: "Source URL is required" });
  }

  try {
    const response = await fetch(source_url);
    const data = await response.text();

    let products;
    try {
      products = JSON.parse(data);
    } catch {
      return res.status(400).json({ error: "Invalid JSON from source" });
    }

    if (!Array.isArray(products)) {
      return res.status(400).json({ error: "Expected an array of products" });
    }

    const insertProduct = db.prepare(
      "INSERT INTO products (name, description, price, stock, category, image_url, seller_id) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );

    let imported = 0;
    for (const p of products) {
      if (p.name && p.price) {
        insertProduct.run(p.name, p.description || "", p.price, p.stock || 0, p.category || "imported", p.image_url || null, req.user.id);
        imported++;
      }
    }

    res.json({ message: `Imported ${imported} products`, total: imported });
  } catch (err) {
    res.status(500).json({ error: "Failed to import products", details: err.message });
  }
});

router.get("/audit-log", authenticate, requireRole("admin"), (req, res) => {
  const { action, user_id, page = 1, limit = 100 } = req.query;
  const offset = (page - 1) * limit;

  let query = "SELECT * FROM audit_log WHERE 1=1";
  const params = [];

  if (action) {
    query += " AND action = ?";
    params.push(action);
  }
  if (user_id) {
    query += " AND user_id = ?";
    params.push(user_id);
  }

  query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
  params.push(parseInt(limit), parseInt(offset));

  const logs = db.prepare(query).all(...params);
  res.json(logs);
});

module.exports = router;
