const express = require("express");
const { authMiddleware } = require("../middleware/auth");
const { subscriptions, credits } = require("@repo/db");

const router = express.Router();

router.get("/", authMiddleware, async (req, res, next) => {
  try {
    const sub = await subscriptions.findByUserId(req.user.id);
    const balance = await credits.getBalance(req.user.id);
    res.json({ subscription: sub, credits: { balance } });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
