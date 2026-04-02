const express = require("express");
const { authMiddleware } = require("../middleware/auth");
const { users } = require("@repo/db");
const { createSubscriptionCheckoutSession } = require("../services/checkoutSession");

const router = express.Router();

router.post("/", authMiddleware, async (req, res, next) => {
  try {
    const { planId, couponCode } = req.body || {};
    if (!planId) {
      const err = new Error("planId required");
      err.status = 400;
      throw err;
    }
    const user = await users.findById(req.user.id);
    if (!user) {
      const err = new Error("User not found");
      err.status = 404;
      throw err;
    }
    const { url, sessionId } = await createSubscriptionCheckoutSession({
      userId: user.id,
      email: user.email,
      planId: Number(planId),
      couponCode: couponCode || undefined,
    });
    res.json({ url, sessionId });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
