const { query } = require("../pool");

async function create({ userId, amount, type, stripePaymentIntentId }) {
  const result = await query(
    `INSERT INTO transactions (user_id, amount, type, stripe_payment_intent_id) VALUES (?, ?, ?, ?)`,
    [userId, amount, type, stripePaymentIntentId || null]
  );
  return result.insertId;
}

module.exports = {
  create,
};
