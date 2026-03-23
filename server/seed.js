require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const db = require("./db");
const bcrypt = require("bcrypt");

async function seed() {
  console.log("Seeding database...");

  const adminPass = await bcrypt.hash("admin123!", 10);
  const userPass = await bcrypt.hash("password123", 10);
  const sellerPass = await bcrypt.hash("seller456!", 10);

  db.prepare(`INSERT OR IGNORE INTO users (email, password, name, role, credit_balance) VALUES (?, ?, ?, ?, ?)`).run("admin@shopnest.com", adminPass, "Admin User", "admin", 1000.0);
  db.prepare(`INSERT OR IGNORE INTO users (email, password, name, role, credit_balance) VALUES (?, ?, ?, ?, ?)`).run("john@example.com", userPass, "John Doe", "customer", 250.0);
  db.prepare(`INSERT OR IGNORE INTO users (email, password, name, role, credit_balance) VALUES (?, ?, ?, ?, ?)`).run("seller@shopnest.com", sellerPass, "Jane Seller", "seller", 500.0);
  db.prepare(`INSERT OR IGNORE INTO users (email, password, name, role, credit_balance) VALUES (?, ?, ?, ?, ?)`).run("bob@example.com", userPass, "Bob Smith", "customer", 100.0);

  const products = [
    ["Wireless Noise-Canceling Headphones", "Premium audio experience with ANC technology", 299.99, 50, "electronics", "/images/headphones.jpg", 3],
    ["Organic Cotton T-Shirt", "Sustainably sourced, ultra-soft cotton tee", 34.99, 200, "clothing", "/images/tshirt.jpg", 3],
    ["Smart Home Hub Pro", "Control all your IoT devices from one place", 149.99, 30, "electronics", "/images/smarthub.jpg", 3],
    ["Artisan Coffee Beans 1kg", "Single-origin Ethiopian Yirgacheffe", 24.99, 100, "food", "/images/coffee.jpg", 3],
    ["Leather Laptop Sleeve", "Handcrafted genuine leather sleeve for 15-inch laptops", 79.99, 45, "accessories", "/images/sleeve.jpg", 3],
    ["Yoga Mat Premium", "Non-slip, eco-friendly yoga mat", 59.99, 80, "fitness", "/images/yogamat.jpg", 3],
    ["Mechanical Keyboard RGB", "Cherry MX switches with per-key RGB lighting", 189.99, 25, "electronics", "/images/keyboard.jpg", 3],
    ["Cast Iron Skillet Set", "Pre-seasoned 3-piece cast iron cookware", 89.99, 60, "kitchen", "/images/skillet.jpg", 3],
    ["Bluetooth Speaker Waterproof", "IPX7 rated portable speaker", 69.99, 70, "electronics", "/images/speaker.jpg", 3],
    ["Running Shoes Ultra", "Lightweight performance running shoes", 129.99, 40, "fitness", "/images/shoes.jpg", 3],
  ];

  const insertProduct = db.prepare(`INSERT OR IGNORE INTO products (name, description, price, stock, category, image_url, seller_id) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  for (const p of products) {
    insertProduct.run(...p);
  }

  const coupons = [
    ["WELCOME10", 10, 100, 0, 20.0, "2027-12-31"],
    ["FLASH50", 50, 5, 0, 100.0, "2027-06-30"],
    ["LOYALTY20", 20, 50, 0, 50.0, "2027-12-31"],
  ];

  const insertCoupon = db.prepare(`INSERT OR IGNORE INTO coupons (code, discount_percent, max_uses, current_uses, min_order, expires_at) VALUES (?, ?, ?, ?, ?, ?)`);
  for (const c of coupons) {
    insertCoupon.run(...c);
  }

  console.log("Database seeded successfully!");
  process.exit(0);
}

seed().catch(console.error);
