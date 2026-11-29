const express = require("express");
const db = require("../config/db");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

function cleanIds(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
}

// Sinisiguradong sa user ang lahat ng piniling damit
async function ownsAllItems(conn, userId, ids) {
  const placeholders = ids.map(() => "?").join(",");
  const [rows] = await conn.execute(
    `SELECT id FROM clothing_items WHERE user_id = ? AND id IN (${placeholders})`,
    [userId, ...ids]
  );
  return rows.length === ids.length;
}

// READ: GET /api/outfits
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT o.id, o.name, o.created_at,
              c.id AS item_id, c.name AS item_name, c.type, c.color, c.style, c.status
       FROM outfits o
       LEFT JOIN outfit_items oi ON oi.outfit_id = o.id
       LEFT JOIN clothing_items c ON c.id = oi.item_id
       WHERE o.user_id = ?
       ORDER BY o.id DESC,
                FIELD(c.type, 'Top', 'Bottom', 'Outerwear', 'Shoes', 'Accessory')`,
      [req.user.id]
    );

    const outfits = new Map();
    rows.forEach((row) => {
      if (!outfits.has(row.id)) {
        outfits.set(row.id, {
          id: row.id,
          name: row.name,
          created_at: row.created_at,
          items: [],
        });
      }
      if (row.item_id) {
        outfits.get(row.id).items.push({
          id: row.item_id,
          name: row.item_name,
          type: row.type,
          color: row.color,
          style: row.style,
          status: row.status,
        });
      }
    });

    res.json([...outfits.values()]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to retrieve outfits" });
  }
});

// CREATE: POST /api/outfits   body: { name, item_ids: [1, 2, 3] }
router.post("/", async (req, res) => {
  const name = String(req.body.name || "").trim().slice(0, 100);
  const itemIds = cleanIds(req.body.item_ids);

  if (!name) return res.status(400).json({ message: "Outfit name is required" });
  if (itemIds.length < 2) {
    return res.status(400).json({ message: "Pick at least 2 clothing items" });
  }

  const conn = await db.getConnection();
  try {
    if (!(await ownsAllItems(conn, req.user.id, itemIds))) {
      return res.status(400).json({ message: "Some items were not found" });
    }

    await conn.beginTransaction();
    const [result] = await conn.execute(
      "INSERT INTO outfits (user_id, name) VALUES (?, ?)",
      [req.user.id, name]
    );
    for (const itemId of itemIds) {
      await conn.execute(
        "INSERT INTO outfit_items (outfit_id, item_id) VALUES (?, ?)",
        [result.insertId, itemId]
      );
    }
    await conn.commit();

    res.status(201).json({ id: result.insertId });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    res.status(500).json({ message: "Unable to create outfit" });
  } finally {
    conn.release();
  }
});

// UPDATE: PUT /api/outfits/:id
router.put("/:id", async (req, res) => {
  const name = String(req.body.name || "").trim().slice(0, 100);
  const itemIds = cleanIds(req.body.item_ids);

  if (!name) return res.status(400).json({ message: "Outfit name is required" });
  if (itemIds.length < 2) {
    return res.status(400).json({ message: "Pick at least 2 clothing items" });
  }

  const conn = await db.getConnection();
  try {
    const [found] = await conn.execute(
      "SELECT id FROM outfits WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!found.length) return res.status(404).json({ message: "Outfit not found" });

    if (!(await ownsAllItems(conn, req.user.id, itemIds))) {
      return res.status(400).json({ message: "Some items were not found" });
    }

    await conn.beginTransaction();
    await conn.execute("UPDATE outfits SET name = ? WHERE id = ?", [name, req.params.id]);
    await conn.execute("DELETE FROM outfit_items WHERE outfit_id = ?", [req.params.id]);
    for (const itemId of itemIds) {
      await conn.execute(
        "INSERT INTO outfit_items (outfit_id, item_id) VALUES (?, ?)",
        [req.params.id, itemId]
      );
    }
    await conn.commit();

    res.json({ message: "Outfit updated" });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    res.status(500).json({ message: "Unable to update outfit" });
  } finally {
    conn.release();
  }
});

// DELETE: DELETE /api/outfits/:id
// Hindi pwedeng burahin ang outfit na nasa history; ang planned na plano nito ay awtomatikong nabubura
router.delete("/:id", async (req, res) => {
  try {
    const [worn] = await db.execute(
      `SELECT id FROM schedules
       WHERE outfit_id = ? AND user_id = ? AND status = 'worn' LIMIT 1`,
      [req.params.id, req.user.id]
    );
    if (worn.length > 0) {
      return res.status(409).json({
        message: "This outfit is in your outfit history, so it can't be deleted.",
      });
    }

    const [result] = await db.execute(
      "DELETE FROM outfits WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Outfit not found" });
    }
    res.json({ message: "Outfit deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to delete outfit" });
  }
});

module.exports = router;