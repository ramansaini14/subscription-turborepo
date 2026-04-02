const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("@repo/config");
const { users } = require("@repo/db");

const router = express.Router();

function issueToken(userId, email) {
  return jwt.sign({ sub: userId, email }, getJwtSecret(), { expiresIn: "7d" });
}

router.post("/register", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      const err = new Error("email and password required");
      err.status = 400;
      throw err;
    }
    const existing = await users.findByEmail(email);
    if (existing) {
      const err = new Error("Email already registered");
      err.status = 409;
      throw err;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const id = await users.create({ email, passwordHash });
    const token = issueToken(id, email);
    res.status(201).json({ token, user: { id, email } });
  } catch (e) {
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      const err = new Error("email and password required");
      err.status = 400;
      throw err;
    }
    const user = await users.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      const err = new Error("Invalid email or password");
      err.status = 401;
      throw err;
    }
    const token = issueToken(user.id, user.email);
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
