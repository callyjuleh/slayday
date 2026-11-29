const express = require("express");
const db = require("../config/db");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseBody(body) {
  return {
    outfitId: Number(body.outfit_id),
    date: String(body.schedule_date || ""),
    time: body.schedule_time ? String(body.schedule_time).slice(0, 5) : null,
    activity: body.activity ? String(body.activity).trim().slice(0, 150) : null,
    notes: body.notes ? String(body.notes).trim().slice(0, 1000) : null,
  };
}

function validate(p) {
  if (!Number.isInteger(p.outfitId) || p.outfitId < 1) return "Please choose an outfit";
  if (!DATE_RE.test(p.date) || Number.isNaN(Date.parse(p.date))) return "Please choose a valid date";
  if (p.time && !TIME_RE.test(p.time)) return "Please enter a valid time";
  return null;
}

async function ownsOutfit(userId, outfitId) {
  const [rows] = await db.execute(
    "SELECT id FROM outfits WHERE id = ? AND user_id = ?",
    [outfitId, userId]
  );
  return rows.length > 0;
}

// READ: GET /api/schedule?status=planned|worn
router.get("/", async (req, res) => {
  try {
    const status = req.query.status === "worn" ? "worn" : "planned";
    const order =
      status === "worn"
        ? "s.schedule_date DESC, s.schedule_time DESC"
        : "s.schedule_date ASC, s.schedule_time ASC";

    const [rows] = await db.execute(
      `SELECT s.id, s.outfit_id, o.name AS outfit_name,
              DATE_FORMAT(s.schedule_date, '%Y-%m-%d') AS schedule_date,
              TIME_FORMAT(s.schedule_time, '%H:%i') AS schedule_time,
              s.activity, s.notes, s.status,
              c.id AS item_id, c.name AS item_name, c.type, c.color, c.style,
              c.status AS item_status
       FROM schedules s
       JOIN outfits o ON o.id = s.outfit_id
       LEFT JOIN outfit_items oi ON oi.outfit_id = o.id
       LEFT JOIN clothing_items c ON c.id = oi.item_id
       WHERE s.user_id = ? AND s.status = ?
       ORDER BY ${order}, s.id ASC,
                FIELD(c.type, 'Top', 'Bottom', 'Outerwear', 'Shoes', 'Accessory')`,
      [req.user.id, status]
    );

    const schedules = new Map();
    rows.forEach((row) => {
      if (!schedules.has(row.id)) {
        schedules.set(row.id, {
          id: row.id,
          outfit_id: row.outfit_id,
          outfit_name: row.outfit_name,
          schedule_date: row.schedule_date,
          schedule_time: row.schedule_time,
          activity: row.activity,
          notes: row.notes,
          status: row.status,
          items: [],
        });
      }
      if (row.item_id) {
        schedules.get(row.id).items.push({
          id: row.item_id,
          name: row.item_name,
          type: row.type,
          color: row.color,
          style: row.style,
          status: row.item_status,
        });
      }
    });

    res.json([...schedules.values()]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to retrieve schedule" });
  }
});

// CREATE: POST /api/schedule
router.post("/", async (req, res) => {
  try {
    const p = parseBody(req.body);
    const problem = validate(p);
    if (problem) return res.status(400).json({ message: problem });

    if (!(await ownsOutfit(req.user.id, p.outfitId))) {
      return res.status(404).json({ message: "Outfit not found" });
    }

    const [result] = await db.execute(
      `INSERT INTO schedules
       (user_id, outfit_id, schedule_date, schedule_time, activity, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, p.outfitId, p.date, p.time, p.activity, p.notes]
    );
    res.status(201).json({ id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to create schedule" });
  }
});

// UPDATE: PUT /api/schedule/:id (planned lang ang pwedeng i-edit)
router.put("/:id", async (req, res) => {
  try {
    const p = parseBody(req.body);
    const problem = validate(p);
    if (problem) return res.status(400).json({ message: problem });

    const [found] = await db.execute(
      "SELECT status FROM schedules WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!found.length) {
      return res.status(404).json({ message: "Schedule not found" });
    }
    if (found[0].status !== "planned") {
      return res.status(409).json({ message: "Worn outfits can't be edited" });
    }

    if (!(await ownsOutfit(req.user.id, p.outfitId))) {
      return res.status(404).json({ message: "Outfit not found" });
    }

    await db.execute(
      `UPDATE schedules
       SET outfit_id = ?, schedule_date = ?, schedule_time = ?, activity = ?, notes = ?
       WHERE id = ? AND user_id = ?`,
      [p.outfitId, p.date, p.time, p.activity, p.notes, req.params.id, req.user.id]
    );
    res.json({ message: "Schedule updated" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to update schedule" });
  }
});

// MARK AS WORN: PATCH /api/schedule/:id/worn
// Clean na damit lang ang nagiging "worn" (hindi ginagalaw ang nasa laundry)
router.patch("/:id/worn", async (req, res) => {
  const conn = await db.getConnection();
  try {
    const [found] = await conn.execute(
      "SELECT id, outfit_id, status FROM schedules WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!found.length) {
      return res.status(404).json({ message: "Schedule not found" });
    }
    if (found[0].status === "worn") {
      return res.status(409).json({ message: "Already marked as worn" });
    }

    await conn.beginTransaction();
    await conn.execute("UPDATE schedules SET status = 'worn' WHERE id = ?", [
      req.params.id,
    ]);
    await conn.execute(
      `UPDATE clothing_items SET status = 'worn'
       WHERE user_id = ? AND status = 'clean'
         AND id IN (SELECT item_id FROM outfit_items WHERE outfit_id = ?)`,
      [req.user.id, found[0].outfit_id]
    );
    await conn.commit();

    res.json({ message: "Marked as worn" });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    res.status(500).json({ message: "Unable to update schedule" });
  } finally {
    conn.release();
  }
});

// DELETE: DELETE /api/schedule/:id
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await db.execute(
      "DELETE FROM schedules WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Schedule not found" });
    }
    res.json({ message: "Schedule deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to delete schedule" });
  }
});

module.exports = router;