const express = require("express");
const fs = require("fs");
const path = require("path");
const fetch = require("node-fetch");
const { authenticate } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.post("/upload", authenticate, upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }

  res.json({
    filename: req.file.filename,
    path: `/uploads/${req.file.filename}`,
    size: req.file.size,
    mimetype: req.file.mimetype,
  });
});

router.get("/download/:filename", authenticate, (req, res) => {
  const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "..", "..", "uploads");
  const filePath = path.resolve(uploadDir, req.params.filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "File not found" });
  }

  res.sendFile(filePath);
});

router.post("/fetch-remote", authenticate, async (req, res) => {
  const { url, save_as } = req.body;

  if (!url) {
    return res.status(400).json({ error: "URL is required" });
  }

  try {
    const response = await fetch(url, { timeout: 15000 });
    const contentType = response.headers.get("content-type");
    const buffer = await response.buffer();

    if (save_as) {
      const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "..", "..", "uploads");
      const savePath = path.join(uploadDir, save_as);
      fs.writeFileSync(savePath, buffer);
      return res.json({ saved: true, path: `/uploads/${save_as}`, size: buffer.length });
    }

    res.json({
      content_type: contentType,
      size: buffer.length,
      data: buffer.toString("base64").substring(0, 1000),
    });
  } catch (err) {
    res.status(502).json({ error: "Failed to fetch remote resource", details: err.message });
  }
});

router.get("/list", authenticate, (req, res) => {
  const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "..", "..", "uploads");
  const subDir = req.query.dir || "";
  const targetDir = path.join(uploadDir, subDir);

  if (!fs.existsSync(targetDir)) {
    return res.status(404).json({ error: "Directory not found" });
  }

  const files = fs.readdirSync(targetDir).map((f) => {
    const stat = fs.statSync(path.join(targetDir, f));
    return {
      name: f,
      size: stat.size,
      isDirectory: stat.isDirectory(),
      modified: stat.mtime,
    };
  });

  res.json(files);
});

module.exports = router;
