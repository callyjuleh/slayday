const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const db = require("../config/db");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

const TYPES = ["Top", "Bottom", "Outerwear", "Shoes", "Accessory"];
const STYLES = ["Casual", "Formal", "Sporty", "Streetwear"];
const STATUSES = ["clean", "worn", "laundry"];

/* ---------- PHOTO UPLOAD ---------- */
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
      const random = Math.round(Math.random() * 1e9);
      cb(null, `${Date.now()}-${random}${EXTENSIONS[file.mimetype]}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!EXTENSIONS[file.mimetype]) {
      return cb(new Error("Only JPG, PNG, or WEBP photos are allowed"));
    }
    cb(null, true);
  },
});

// Para maging malinaw na 400 (hindi 500) ang error ng upload
function uploadPhoto(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (err) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "Photo is too large (max 5 MB)"
          : err.message || "Invalid photo";
      return res.status(400).json({ message });
    }
    next();
  });
}

// Sinusuri ang mismong laman ng file, hindi lang ang pangalan
function looksLikeImage(filePath) {
  const fd = fs.openSync(filePath, "r");
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);

  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const isWebp =
    buf.subarray(0, 4).toString() === "RIFF" &&
    buf.subarray(8, 12).toString() === "WEBP";
  return isJpeg || isPng || isWebp;
}

function discard(file) {
  if (file) fs.unlink(file.path, () => {});
}

function removeStored(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("/uploads/")) return;
  fs.unlink(path.join(UPLOAD_DIR, path.basename(imageUrl)), () => {});
}

/* ---------- VALIDATION ---------- */
function readItem(body = {}) {
  return {
    name: String(body.name ?? "").trim(),
    type: String(body.type ?? "").trim(),
    color: String(body.color ?? "").trim(),
    style: String(body.style ?? "").trim() || null,
    status: body.status ?? "clean",
  };
}

function validateItem(item) {
  if (!item.name || !item.type || !item.color) {
    return "Name, type, and color are required";
  }
  if (item.name.length > 100) return "Name is too long (max 100 characters)";
  if (item.color.length > 50) return "Color is too long (max 50 characters)";
  if (!TYPES.includes(item.type)) return `Type must be one of: ${TYPES.join(", ")}`;
  if (item.style && !STYLES.includes(item.style)) {
    return `Style must be one of: ${STYLES.join(", ")}`;
  }
  if (!STATUSES.includes(item.status)) {
    return "Status must be clean, worn, or laundry";
  }
  return null;
}

/* ---------- ROUTES ---------- */

// READ ALL: GET /api/items
router.get("/", async (req, res) => {
  try {
    const { search, type, color, status } = req.query;
    let sql = "SELECT * FROM clothing_items WHERE user_id = ?";
    const params = [req.user.id];

    if (search) { sql += " AND name LIKE ?";  params.push(`%${search}%`); }
    if (type)   { sql += " AND type = ?";     params.push(type); }
    if (color)  { sql += " AND color LIKE ?"; params.push(`%${color}%`); }
    if (status) { sql += " AND status = ?";   params.push(status); }

    sql += " ORDER BY id DESC";
    const [items] = await db.execute(sql, params);
    res.json(items);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to retrieve items" });
  }
});

// READ ONE: GET /api/items/:id
router.get("/:id", async (req, res) => {
  try {
    const [items] = await db.execute(
      "SELECT * FROM clothing_items WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!items.length) {
      return res.status(404).json({ message: "Item not found" });
    }
    res.json(items[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to retrieve item" });
  }
});

// CREATE: POST /api/items  (JSON o multipart na may field na "image")
router.post("/", uploadPhoto, async (req, res) => {
  const file = req.file;
  try {
    if (file && !looksLikeImage(file.path)) {
      discard(file);
      return res.status(400).json({ message: "That file is not a valid photo" });
    }

    const item = readItem(req.body);
    const problem = validateItem(item);
    if (problem) {
      discard(file);
      return res.status(400).json({ message: problem });
    }

    const imageUrl = file ? `/uploads/${file.filename}` : null;
    const [result] = await db.execute(
      `INSERT INTO clothing_items (user_id, name, type, color, style, status, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, item.name, item.type, item.color, item.style, item.status, imageUrl]
    );
    res.status(201).json({ id: result.insertId, image_url: imageUrl });
  } catch (error) {
    discard(file);
    console.error(error);
    res.status(500).json({ message: "Unable to create item" });
  }
});

// UPDATE: PUT /api/items/:id
// Bagong "image" = palitan ang litrato; remove_image="true" = alisin ang litrato
router.put("/:id", uploadPhoto, async (req, res) => {
  const file = req.file;
  try {
    if (file && !looksLikeImage(file.path)) {
      discard(file);
      return res.status(400).json({ message: "That file is not a valid photo" });
    }

    const body = req.body || {};
    const item = readItem(body);
    const problem = validateItem(item);
    if (problem) {
      discard(file);
      return res.status(400).json({ message: problem });
    }

    const [found] = await db.execute(
      "SELECT image_url FROM clothing_items WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!found.length) {
      discard(file);
      return res.status(404).json({ message: "Item not found" });
    }

    const oldUrl = found[0].image_url;
    let imageUrl = oldUrl;
    if (file) imageUrl = `/uploads/${file.filename}`;
    else if (body.remove_image === "true") imageUrl = null;

    await db.execute(
      `UPDATE clothing_items
       SET name = ?, type = ?, color = ?, style = ?, status = ?, image_url = ?
       WHERE id = ? AND user_id = ?`,
      [item.name, item.type, item.color, item.style, item.status, imageUrl, req.params.id, req.user.id]
    );

    if (imageUrl !== oldUrl) removeStored(oldUrl);
    res.json({ message: "Item updated", image_url: imageUrl });
  } catch (error) {
    discard(file);
    console.error(error);
    res.status(500).json({ message: "Unable to update item" });
  }
});

// DELETE: DELETE /api/items/:id
router.delete("/:id", async (req, res) => {
  try {
    const [found] = await db.execute(
      "SELECT image_url FROM clothing_items WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!found.length) {
      return res.status(404).json({ message: "Item not found" });
    }

    await db.execute("DELETE FROM clothing_items WHERE id = ? AND user_id = ?", [
      req.params.id,
      req.user.id,
    ]);
    removeStored(found[0].image_url);
    res.json({ message: "Item deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to delete item" });
  }
});

module.exports = router;