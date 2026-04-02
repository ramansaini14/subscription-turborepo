const express = require("express");
const { authMiddleware } = require("../middleware/auth");
const { users } = require("@repo/db");
const { createCreditsCheckoutSession } = require("../services/checkoutSession");

const router = express.Router();

router.post("/", authMiddleware, async (req, res, next) => {
  try {
    const user = await users.findById(req.user.id);
    if (!user) {
      const err = new Error("User not found");
      err.status = 404;
      throw err;
    }
    const { url, sessionId } = await createCreditsCheckoutSession({
      userId: user.id,
      email: user.email,
    });
    res.json({ url, sessionId });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
