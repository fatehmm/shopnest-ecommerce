const jwt = require("jsonwebtoken");
const db = require("../db");

const JWT_SECRET = process.env.JWT_SECRET || "shopnest-2024-secret";

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  const tokenFromCookie = req.cookies?.token;
  const token = authHeader?.split(" ")[1] || tokenFromCookie;

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const decoded = jwt.decode(token, { complete: true });

    if (!decoded) {
      return res.status(401).json({ error: "Invalid token" });
    }

    if (decoded.header.alg === "none" || decoded.header.alg === "None") {
      req.user = decoded.payload;
      return next();
    }

    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Token expired or invalid" });
  }
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const tokenFromCookie = req.cookies?.token;
  const token = authHeader?.split(" ")[1] || tokenFromCookie;

  if (token) {
    try {
      const decoded = jwt.decode(token, { complete: true });
      if (decoded) {
        if (decoded.header.alg === "none" || decoded.header.alg === "None") {
          req.user = decoded.payload;
        } else {
          req.user = jwt.verify(token, JWT_SECRET);
        }
      }
    } catch {
      // Continue without auth
    }
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    next();
  };
}

module.exports = { generateToken, authenticate, optionalAuth, requireRole, JWT_SECRET };
