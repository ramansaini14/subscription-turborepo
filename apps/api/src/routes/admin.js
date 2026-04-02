const express = require("express");
const { discounts } = require("@repo/db");
const { adminAuth } = require("../middleware/adminAuth");

const router = express.Router();

function serializeSaleRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    percentOff: Number(row.value),
    active: Boolean(row.active),
    startDate: row.start_date ? new Date(row.start_date).toISOString() : null,
    endDate: row.end_date ? new Date(row.end_date).toISOString() : null,
  };
}

function parseRequiredDate(value, label) {
  if (value == null || value === "") {
    const err = new Error(`${label} is required`);
    err.status = 400;
    throw err;
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    const err = new Error(`${label} is not a valid date`);
    err.status = 400;
    throw err;
  }
  return d;
}

router.get("/sale", adminAuth, async (_req, res, next) => {
  try {
    const row = await discounts.getBlackFridaySaleRow();
    res.json({ sale: serializeSaleRow(row) });
  } catch (e) {
    next(e);
  }
});

router.put("/sale", adminAuth, async (req, res, next) => {
  try {
    const { name, percentOff, active, startDate, endDate } = req.body || {};
    const start = parseRequiredDate(startDate, "startDate");
    const end = parseRequiredDate(endDate, "endDate");
    if (end <= start) {
      const err = new Error("endDate must be after startDate");
      err.status = 400;
      throw err;
    }
    const pct = percentOff != null ? Number(percentOff) : 25;
    if (Number.isNaN(pct) || pct < 1 || pct > 100) {
      const err = new Error("percentOff must be between 1 and 100");
      err.status = 400;
      throw err;
    }
    const saleName = typeof name === "string" && name.trim() ? name.trim() : "Sale";
    const isActive = Boolean(active);

    const existing = await discounts.getBlackFridaySaleRow();
    if (existing) {
      await discounts.updateBlackFridaySaleRow(existing.id, {
        name: saleName,
        value: pct,
        active: isActive,
        startDate: start,
        endDate: end,
      });
    } else {
      await discounts.insertBlackFridaySaleRow({
        name: saleName,
        value: pct,
        active: isActive,
        startDate: start,
        endDate: end,
      });
    }

    const row = await discounts.getBlackFridaySaleRow();
    res.json({ sale: serializeSaleRow(row) });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
