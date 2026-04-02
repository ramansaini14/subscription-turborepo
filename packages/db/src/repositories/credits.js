const { query } = require("../pool");

async function ensureRow(userId) {
  const rows = await query("SELECT id, balance FROM credits WHERE user_id = ?", [userId]);
  if (rows.length) return rows[0];
  await query("INSERT INTO credits (user_id, balance) VALUES (?, 0)", [userId]);
  const again = await query("SELECT id, balance FROM credits WHERE user_id = ?", [userId]);
  return again[0];
}

async function addBalance(userId, delta) {
  await ensureRow(userId);
  await query("UPDATE credits SET balance = balance + ? WHERE user_id = ?", [delta, userId]);
  const rows = await query("SELECT balance FROM credits WHERE user_id = ?", [userId]);
  return rows[0].balance;
}

async function getBalance(userId) {
  const row = await ensureRow(userId);
  return row.balance;
}

module.exports = {
  ensureRow,
  addBalance,
  getBalance,
};
