const express = require("express");
const db = require("../config/db");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

// GET /api/dashboard
router.get("/", async (req, res) => {
  try {
    const userId = req.user.id;

    const [statusRows] = await db.execute(
      "SELECT status, COUNT(*) AS count FROM clothing_items WHERE user_id = ? GROUP BY status",
      [userId]
    );

    const totals = { total: 0, clean: 0, worn: 0, laundry: 0 };
    statusRows.forEach((row) => {
      totals[row.status] = row.count;
      totals.total += row.count;
    });

    const [outfitRows] = await db.execute(
      "SELECT COUNT(*) AS count FROM outfits WHERE user_id = ?",
      [userId]
    );
    totals.outfits = outfitRows[0].count;

    const [recentItems] = await db.execute(
      "SELECT id, name, type, color, status FROM clothing_items WHERE user_id = ? ORDER BY id DESC LIMIT 5",
      [userId]
    );

    const [upcoming] = await db.execute(
      `SELECT s.id, DATE_FORMAT(s.schedule_date, '%Y-%m-%d') AS schedule_date,
              s.activity, o.name AS outfit_name
       FROM schedules s
       JOIN outfits o ON o.id = s.outfit_id
       WHERE s.user_id = ? AND s.status = 'planned' AND s.schedule_date >= CURDATE()
       ORDER BY s.schedule_date ASC
       LIMIT 5`,
      [userId]
    );

    res.json({ totals, recentItems, upcoming });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to load dashboard" });
  }
});

module.exports = router;