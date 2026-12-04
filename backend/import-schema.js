require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
    ssl: { rejectUnauthorized: false },
    connectTimeout: 30000,
  });

  await conn.query(
    fs.readFileSync(path.join(__dirname, "..", "database", "schema.sql"), "utf8")
  );

  const [tables] = await conn.query("SHOW TABLES");
  console.log("Tables sa Railway DB:", tables.map((t) => Object.values(t)[0]));

  await conn.end();
})().catch((e) => {
  console.error("Failed:", e.message);
  process.exit(1);
});