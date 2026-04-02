const { query } = require("../pool");

async function create({ userId, creditsAdded, amount }) {
  const result = await query(
    "INSERT INTO credit_purchases (user_id, credits_added, amount) VALUES (?, ?, ?)",
    [userId, creditsAdded, amount]
  );
  return result.insertId;
}

module.exports = {
  create,
};
