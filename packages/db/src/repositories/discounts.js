const { query } = require("../pool");

/**
 * Active Black Friday (or sale) row: active flag, date window, is_black_friday = 1
 */
async function getActiveBlackFriday(now = new Date()) {
  const rows = await query(
    `SELECT id, name, type, value, is_black_friday, active, start_date, end_date
     FROM discounts
     WHERE active = 1 AND is_black_friday = 1
       AND (start_date IS NULL OR start_date <= ?)
       AND (end_date IS NULL OR end_date >= ?)
     ORDER BY id DESC
     LIMIT 1`,
    [now, now]
  );
  return rows[0] || null;
}

/**
 * The configured sale row (even if inactive or outside dates) — for admin UI.
 */
async function getBlackFridaySaleRow() {
  const rows = await query(
    `SELECT id, name, type, value, is_black_friday, active, start_date, end_date
     FROM discounts WHERE is_black_friday = 1 ORDER BY id DESC LIMIT 1`
  );
  return rows[0] || null;
}

async function updateBlackFridaySaleRow(id, { name, value, active, startDate, endDate }) {
  await query(
    `UPDATE discounts SET
       name = ?,
       value = ?,
       active = ?,
       start_date = ?,
       end_date = ?
     WHERE id = ?`,
    [name, value, active ? 1 : 0, startDate, endDate, id]
  );
}

async function insertBlackFridaySaleRow({ name, value, active, startDate, endDate }) {
  const result = await query(
    `INSERT INTO discounts (name, type, value, is_black_friday, active, start_date, end_date)
     VALUES (?, 'percentage', ?, 1, ?, ?, ?)`,
    [name, value, active ? 1 : 0, startDate, endDate]
  );
  return result.insertId;
}

module.exports = {
  getActiveBlackFriday,
  getBlackFridaySaleRow,
  updateBlackFridaySaleRow,
  insertBlackFridaySaleRow,
};
