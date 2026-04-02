const { query } = require("../pool");

async function findByCode(code) {
  const rows = await query(
    `SELECT id, code, discount_percentage, active, expires_at FROM coupons
     WHERE UPPER(code) = UPPER(?) AND active = 1
       AND (expires_at IS NULL OR expires_at > NOW())`,
    [code]
  );
  return rows[0] || null;
}

async function hasRedeemed(userId, couponId) {
  const rows = await query(
    "SELECT id FROM coupon_redemptions WHERE user_id = ? AND coupon_id = ?",
    [userId, couponId]
  );
  return rows.length > 0;
}

async function recordRedemption(userId, couponId) {
  await query("INSERT INTO coupon_redemptions (user_id, coupon_id) VALUES (?, ?)", [
    userId,
    couponId,
  ]);
}

module.exports = {
  findByCode,
  hasRedeemed,
  recordRedemption,
};
