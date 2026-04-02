const express = require("express");
const { authMiddleware } = require("../middleware/auth");
const { resolveSubscriptionDiscount } = require("../services/discountEngine");

const router = express.Router();

router.post("/", authMiddleware, async (req, res, next) => {
  try {
    const { code } = req.body || {};
    if (!code) {
      const err = new Error("code required");
      err.status = 400;
      throw err;
    }
    const resolved = await resolveSubscriptionDiscount({
      userId: req.user.id,
      couponCode: code,
    });
    if (resolved.kind !== "coupon") {
      const err = new Error("Invalid or unavailable coupon");
      err.status = 400;
      throw err;
    }
    res.json({
      valid: true,
      percentOff: resolved.percent,
      code: resolved.couponRow.code,
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
