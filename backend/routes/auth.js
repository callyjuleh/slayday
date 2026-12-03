const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const auth = require("../middleware/auth");

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// REGISTER: POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const fullName = String(req.body.full_name ?? "").trim();
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");

    if (fullName.length < 2 || fullName.length > 150) {
      return res.status(400).json({ message: "Please enter your full name" });
    }
    if (!EMAIL_RE.test(email) || email.length > 150) {
      return res.status(400).json({ message: "Please enter a valid email" });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }
    // Hanggang 72 bytes lang ang binabasa ng bcrypt
    if (Buffer.byteLength(password) > 72) {
      return res.status(400).json({ message: "Password is too long (max 72 characters)" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
      [fullName, email, passwordHash]
    );

    res.status(201).json({
      token: createToken(result.insertId),
      user: { id: result.insertId, full_name: fullName, email },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email is already registered" });
    }
    console.error(error);
    res.status(500).json({ message: "Unable to register" });
  }
});

// LOGIN: POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const [users] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
    const user = users[0];
    const valid = user && (await bcrypt.compare(password, user.password_hash));

    if (!valid) {
      return res.status(401).json({ message: "Incorrect email or password" });
    }

    res.json({
      token: createToken(user.id),
      user: { id: user.id, full_name: user.full_name, email: user.email },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to log in" });
  }
});

// CURRENT USER: GET /api/auth/me
router.get("/me", auth, async (req, res) => {
  try {
    const [users] = await db.execute(
      "SELECT id, full_name, email FROM users WHERE id = ?",
      [req.user.id]
    );
    if (!users.length) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(users[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to retrieve user" });
  }
});
// CHANGE PASSWORD: POST /api/auth/change-password
router.post("/change-password", auth, async (req, res) => {
  try {
    const current = String(req.body.current_password ?? "");
    const next = String(req.body.new_password ?? "");

    if (next.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }
    if (Buffer.byteLength(next) > 72) {
      return res.status(400).json({ message: "Password is too long (max 72 characters)" });
    }

    const [users] = await db.execute(
      "SELECT password_hash FROM users WHERE id = ?",
      [req.user.id]
    );
    if (!users.length) {
      return res.status(404).json({ message: "User not found" });
    }

    const valid = await bcrypt.compare(current, users[0].password_hash);
    if (!valid) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    const hash = await bcrypt.hash(next, 10);
    await db.execute("UPDATE users SET password_hash = ? WHERE id = ?", [
      hash,
      req.user.id,
    ]);

    res.json({ message: "Password updated" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to change password" });
  }
});

module.exports = router;

