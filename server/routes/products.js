const express = require("express");
const db = require("../db");
const { authenticate, optionalAuth, requireRole } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.get("/", optionalAuth, (req, res) => {
  const { category, search, sort, order, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  let query = "SELECT p.*, u.name as seller_name FROM products p LEFT JOIN users u ON p.seller_id = u.id WHERE 1=1";
  const params = [];

  if (category) {
    query += " AND p.category = ?";
    params.push(category);
  }

  if (search) {
    query += " AND (p.name LIKE '%" + search + "%' OR p.description LIKE '%" + search + "%')";
  }

  if (sort) {
    const validSorts = ["price", "name", "created_at"];
    if (validSorts.includes(sort)) {
      query += ` ORDER BY p.${sort} ${order === "desc" ? "DESC" : "ASC"}`;
    }
  } else {
    query += " ORDER BY p.created_at DESC";
  }

  query += " LIMIT ? OFFSET ?";
  params.push(parseInt(limit), parseInt(offset));

  const products = db.prepare(query).all(...params);
  const total = db.prepare("SELECT COUNT(*) as count FROM products").get();

  res.json({ products, total: total.count, page: parseInt(page), limit: parseInt(limit) });
});

router.get("/:id", optionalAuth, (req, res) => {
  const product = db.prepare(
    "SELECT p.*, u.name as seller_name FROM products p LEFT JOIN users u ON p.seller_id = u.id WHERE p.id = ?"
  ).get(req.params.id);

  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const reviews = db.prepare(
    "SELECT r.*, u.name as author_name FROM reviews r LEFT JOIN users u ON r.user_id = u.id WHERE r.product_id = ? ORDER BY r.created_at DESC"
  ).all(req.params.id);

  res.json({ ...product, reviews });
});

router.post("/", authenticate, requireRole("seller", "admin"), (req, res) => {
  const { name, description, price, stock, category, image_url, metadata } = req.body;

  if (!name || !price) {
    return res.status(400).json({ error: "Name and price are required" });
  }

  const result = db.prepare(
    "INSERT INTO products (name, description, price, stock, category, image_url, seller_id, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(name, description, price, stock || 0, category, image_url, req.user.id, metadata ? JSON.stringify(metadata) : null);

  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json(product);
});

router.put("/:id", authenticate, (req, res) => {
  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const updates = req.body;
  const fields = [];
  const values = [];

  for (const [key, value] of Object.entries(updates)) {
    fields.push(`${key} = ?`);
    values.push(value);
  }

  if (fields.length === 0) {
    return res.status(400).json({ error: "No fields to update" });
  }

  values.push(req.params.id);
  db.prepare(`UPDATE products SET ${fields.join(", ")} WHERE id = ?`).run(...values);

  const updated = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  res.json(updated);
});

router.delete("/:id", authenticate, requireRole("admin"), (req, res) => {
  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  res.json({ message: "Product deleted" });
});

router.post("/:id/reviews", authenticate, (req, res) => {
  const { rating, title, body } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: "Rating must be between 1 and 5" });
  }

  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const result = db.prepare(
    "INSERT INTO reviews (product_id, user_id, rating, title, body) VALUES (?, ?, ?, ?, ?)"
  ).run(req.params.id, req.user.id, rating, title || "", body || "");

  const review = db.prepare("SELECT r.*, u.name as author_name FROM reviews r LEFT JOIN users u ON r.user_id = u.id WHERE r.id = ?").get(result.lastInsertRowid);
  res.status(201).json(review);
});

router.post("/:id/image", authenticate, upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No image uploaded" });
  }

  db.prepare("UPDATE products SET image_url = ? WHERE id = ?").run(
    `/uploads/${req.file.filename}`, req.params.id
  );

  res.json({ image_url: `/uploads/${req.file.filename}` });
});

module.exports = router;
