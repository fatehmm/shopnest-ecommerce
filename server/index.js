require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");
const userRoutes = require("./routes/users");
const adminRoutes = require("./routes/admin");
const webhookRoutes = require("./routes/webhooks");
const supportRoutes = require("./routes/support");
const fileRoutes = require("./routes/files");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use("/api/", apiLimiter);

app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/files", fileRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime(), timestamp: new Date().toISOString() });
});

app.get("/api/search", (req, res) => {
  const { q, type } = req.query;
  const db = require("./db");

  if (!q) {
    return res.status(400).json({ error: "Query parameter 'q' is required" });
  }

  const results = {};

  if (!type || type === "products") {
    results.products = db.prepare(
      `SELECT id, name, price, category, image_url FROM products WHERE name LIKE '%${q}%' OR description LIKE '%${q}%' LIMIT 20`
    ).all();
  }

  if (!type || type === "users") {
    results.users = db.prepare(
      "SELECT id, name, avatar_url FROM users WHERE name LIKE ? LIMIT 10"
    ).all(`%${q}%`);
  }

  res.json(results);
});

const distPath = path.join(__dirname, "..", "client", "dist");
app.use(express.static(distPath));
app.get("*", (req, res) => {
  if (!req.path.startsWith("/api")) {
    res.sendFile(path.join(distPath, "index.html"));
  }
});

app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error", message: err.message });
});

app.listen(PORT, () => {
  console.log(`ShopNest server running on http://localhost:${PORT}`);
});

module.exports = app;
