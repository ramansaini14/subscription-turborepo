const { discounts, coupons } = require("@repo/db");

/**
 * Resolves which discount applies for a subscription checkout.
 * Rules: BF and coupons cannot combine; coupons only on "normal" plans (no concurrent BF).
 * @returns {Promise<{ kind: 'none' } | { kind: 'black_friday', percent: number, discountRow: object } | { kind: 'coupon', percent: number, couponRow: object }>}
 */
async function resolveSubscriptionDiscount({ userId, couponCode }) {
  const bf = await discounts.getActiveBlackFriday();

  if (couponCode && String(couponCode).trim()) {
    if (bf) {
      const err = new Error("Coupons cannot be combined with an active sale");
      err.status = 400;
      throw err;
    }
    const row = await coupons.findByCode(String(couponCode).trim());
    if (!row) {
      const err = new Error("Invalid or expired coupon");
      err.status = 400;
      throw err;
    }
    const redeemed = await coupons.hasRedeemed(userId, row.id);
    if (redeemed) {
      const err = new Error("Coupon already used");
      err.status = 400;
      throw err;
    }
    return {
      kind: "coupon",
      percent: Number(row.discount_percentage),
      couponRow: row,
    };
  }

  if (bf) {
    return {
      kind: "black_friday",
      percent: Number(bf.value),
      discountRow: bf,
    };
  }

  return { kind: "none" };
}

module.exports = { resolveSubscriptionDiscount };
