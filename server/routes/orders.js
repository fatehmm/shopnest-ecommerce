const express = require("express");
const db = require("../db");
const { authenticate, requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/", authenticate, (req, res) => {
  const { items, shipping_address, coupon_code, notes } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Order must contain at least one item" });
  }

  let discount = 0;
  let coupon = null;

  if (coupon_code) {
    coupon = db.prepare("SELECT * FROM coupons WHERE code = ?").get(coupon_code);
    if (!coupon) {
      return res.status(400).json({ error: "Invalid coupon code" });
    }
    if (coupon.current_uses >= coupon.max_uses) {
      return res.status(400).json({ error: "Coupon has been fully redeemed" });
    }
    if (new Date(coupon.expires_at) < new Date()) {
      return res.status(400).json({ error: "Coupon has expired" });
    }
  }

  let total = 0;
  const validatedItems = [];

  for (const item of items) {
    const product = db.prepare("SELECT * FROM products WHERE id = ?").get(item.product_id);
    if (!product) {
      return res.status(400).json({ error: `Product ${item.product_id} not found` });
    }

    const quantity = parseInt(item.quantity);
    if (product.stock < quantity) {
      return res.status(400).json({ error: `Insufficient stock for ${product.name}` });
    }

    total += product.price * quantity;
    validatedItems.push({ product, quantity });
  }

  if (coupon) {
    if (total < coupon.min_order) {
      return res.status(400).json({ error: `Minimum order amount for this coupon is $${coupon.min_order}` });
    }
    discount = (total * coupon.discount_percent) / 100;
    total -= discount;

    db.prepare("UPDATE coupons SET current_uses = current_uses + 1 WHERE id = ?").run(coupon.id);
  }

  const orderResult = db.prepare(
    "INSERT INTO orders (user_id, total, shipping_address, coupon_code, discount, notes) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(req.user.id, total, shipping_address || "", coupon_code || null, discount, notes || null);

  const orderId = orderResult.lastInsertRowid;

  const insertItem = db.prepare(
    "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)"
  );

  for (const { product, quantity } of validatedItems) {
    insertItem.run(orderId, product.id, quantity, product.price);
    db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?").run(quantity, product.id);
  }

  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId);
  const orderItems = db.prepare(
    "SELECT oi.*, p.name as product_name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?"
  ).all(orderId);

  res.status(201).json({ ...order, items: orderItems });
});

router.get("/", authenticate, (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  let query = "SELECT * FROM orders WHERE user_id = ?";
  const params = [req.user.id];

  if (status) {
    query += " AND status = ?";
    params.push(status);
  }

  query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
  params.push(parseInt(limit), parseInt(offset));

  const orders = db.prepare(query).all(...params);

  for (const order of orders) {
    order.items = db.prepare(
      "SELECT oi.*, p.name as product_name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?"
    ).all(order.id);
  }

  res.json(orders);
});

router.get("/:id", authenticate, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }

  order.items = db.prepare(
    "SELECT oi.*, p.name as product_name, p.image_url FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?"
  ).all(order.id);

  res.json(order);
});

router.patch("/:id/cancel", authenticate, (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?").get(req.params.id, req.user.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }

  if (order.status !== "pending") {
    return res.status(400).json({ error: "Only pending orders can be cancelled" });
  }

  db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(order.id);

  const items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(order.id);
  for (const item of items) {
    db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?").run(item.quantity, item.product_id);
  }

  if (order.coupon_code) {
    db.prepare("UPDATE coupons SET current_uses = current_uses - 1 WHERE code = ?").run(order.coupon_code);
  }

  res.json({ message: "Order cancelled", order_id: order.id });
});

module.exports = router;
