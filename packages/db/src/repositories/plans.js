const { query } = require("../pool");

async function findAll() {
  return query(
    "SELECT id, name, duration_type, price, credits, stripe_price_id FROM plans ORDER BY duration_type, id"
  );
}

async function findById(id) {
  const rows = await query(
    "SELECT id, name, duration_type, price, credits, stripe_price_id FROM plans WHERE id = ?",
    [id]
  );
  return rows[0] || null;
}

module.exports = {
  findAll,
  findById,
};
