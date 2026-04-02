const { query } = require("../pool");

async function findById(id) {
  const rows = await query("SELECT id, email, stripe_customer_id, created_at FROM users WHERE id = ?", [
    id,
  ]);
  return rows[0] || null;
}

async function findByEmail(email) {
  const rows = await query("SELECT * FROM users WHERE email = ?", [email]);
  return rows[0] || null;
}

async function create({ email, passwordHash }) {
  const result = await query("INSERT INTO users (email, password_hash) VALUES (?, ?)", [
    email,
    passwordHash,
  ]);
  return result.insertId;
}

async function setStripeCustomerId(userId, stripeCustomerId) {
  await query("UPDATE users SET stripe_customer_id = ? WHERE id = ?", [stripeCustomerId, userId]);
}

module.exports = {
  findById,
  findByEmail,
  create,
  setStripeCustomerId,
};
