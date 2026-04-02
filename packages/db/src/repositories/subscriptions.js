const { query } = require("../pool");

async function upsertFromStripe({
  userId,
  planId,
  stripeSubscriptionId,
  status,
  startDate,
  endDate,
  autoRenew,
}) {
  const existing = await query(
    "SELECT id FROM subscriptions WHERE stripe_subscription_id = ?",
    [stripeSubscriptionId]
  );
  if (existing.length) {
    await query(
      `UPDATE subscriptions SET status = ?, start_date = ?, end_date = ?, auto_renew = ?, plan_id = ?
       WHERE stripe_subscription_id = ?`,
      [status, startDate, endDate, autoRenew ? 1 : 0, planId, stripeSubscriptionId]
    );
    return existing[0].id;
  }
  const result = await query(
    `INSERT INTO subscriptions (user_id, plan_id, stripe_subscription_id, status, start_date, end_date, auto_renew)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [userId, planId, stripeSubscriptionId, status, startDate, endDate, autoRenew ? 1 : 0]
  );
  return result.insertId;
}

async function findByUserId(userId) {
  const rows = await query(
    `SELECT s.*, p.name AS plan_name, p.duration_type, p.credits AS plan_credits, p.price AS plan_price
     FROM subscriptions s
     JOIN plans p ON p.id = s.plan_id
     WHERE s.user_id = ?
     ORDER BY s.id DESC
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

async function updateDatesByStripeId(stripeSubscriptionId, { endDate, status }) {
  await query(
    "UPDATE subscriptions SET end_date = COALESCE(?, end_date), status = COALESCE(?, status) WHERE stripe_subscription_id = ?",
    [endDate, status, stripeSubscriptionId]
  );
}

module.exports = {
  upsertFromStripe,
  findByUserId,
  updateDatesByStripeId,
};
