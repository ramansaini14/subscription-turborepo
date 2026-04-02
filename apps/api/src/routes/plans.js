const express = require("express");
const { plans, discounts } = require("@repo/db");

const router = express.Router();

router.get("/", async (_req, res, next) => {
  try {
    const rows = await plans.findAll();
    const live = await discounts.getActiveBlackFriday();
    const sale = live
      ? {
          active: true,
          name: live.name,
          percentOff: Number(live.value),
          startsAt: live.start_date ? new Date(live.start_date).toISOString() : null,
          endsAt: live.end_date ? new Date(live.end_date).toISOString() : null,
        }
      : null;
    res.json({ plans: rows, sale });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
