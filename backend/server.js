require("dotenv").config();
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const db = require("./config/db");
const path = require("path");

const authRoutes = require("./routes/auth");
const itemRoutes = require("./routes/items");
const outfitRoutes = require("./routes/outfits");
const scheduleRoutes = require("./routes/schedule");
const dashboardRoutes = require("./routes/dashboard");
const weatherRoutes = require("./routes/weather");

const hasDatabaseUrl = !!process.env.DATABASE_URL;

const missing = [
  ...(!hasDatabaseUrl
    ? ["DB_HOST", "DB_USER", "DB_NAME"]
    : []),
  "JWT_SECRET",
].filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`Missing in backend/.env: ${missing.join(", ")}`);
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 16) {
  console.warn("Warning: JWT_SECRET is short. Use a longer random value.");
}

const app = express();

const clientUrls = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""));

// Pinapayagan din ang lahat ng Vercel link na nagsisimula sa "slay"
// (production, branch, preview, at ang may random hash)
const vercelPattern = /^https:\/\/slay[a-z0-9-]*\.vercel\.app$/;

app.use(
  cors({
    origin: (origin, callback) => {
      const allowed =
        !origin ||
        clientUrls.includes(origin) ||
        origin === "http://127.0.0.1:5173" ||
        vercelPattern.test(origin);
      callback(null, allowed);
    },
  })
);
app.use(express.json({ limit: "100kb" }));
// Mga litrato ng damit
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Limitahan ang maling login/register attempts (hindi binibilang ang matagumpay)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again in a few minutes." },
});

app.get("/api/health", (req, res) => {
  res.json({ message: "SlayDay API is running" });
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/outfits", outfitRoutes);
app.use("/api/schedule", scheduleRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/weather", weatherRoutes);

// Hindi kilalang API route
app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found" });
});

// Global error handler (hal. maling JSON)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request" });
  }
  console.error(err);
  res.status(500).json({ message: "Something went wrong" });
});

// Sinusuri ang database bago mag-listen
async function checkDatabase() {
  try {
    await db.query("SELECT 1");
  } catch (error) {
    console.error("Cannot connect to MySQL:", error.code || error.message);
    console.error(
      "Check that MySQL is running and DB_USER, DB_PASSWORD, and DB_NAME in .env are correct."
    );
    process.exit(1);
  }

  const expected = ["users", "clothing_items", "outfits", "outfit_items", "schedules"];
  const [rows] = await db.query("SHOW TABLES");
  const existing = rows.map((row) => Object.values(row)[0]);
  const missingTables = expected.filter((name) => !existing.includes(name));
  if (missingTables.length > 0) {
    console.error(`Missing tables: ${missingTables.join(", ")}. Run database/schema.sql first.`);
    process.exit(1);
  }

  const [columns] = await db.query("SHOW COLUMNS FROM schedules LIKE 'schedule_time'");
  if (columns.length === 0) {
    console.error("The schedules table has no schedule_time column. Run the ALTER TABLE statement.");
    process.exit(1);
  }

  if (typeof fetch !== "function") {
    console.warn("Warning: this Node version has no fetch. Weather needs Node 18 or newer.");
  }

  const [imageColumn] = await db.query("SHOW COLUMNS FROM clothing_items LIKE 'image_url'");
  if (imageColumn.length === 0) {
    console.error("The clothing_items table has no image_url column. Run the ALTER TABLE statement.");
    process.exit(1);
  }
}

async function start() {
  await checkDatabase();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log("Database connected");
    console.log(`SlayDay server running on port ${PORT}`);
  });
}

start();