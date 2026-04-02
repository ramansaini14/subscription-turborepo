const mysql = require("mysql2/promise");
const { getDbConfig } = require("@repo/config");

let pool;

function getPool() {
  if (!pool) {
    const cfg = getDbConfig();
    const opts = {
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    };
    if (cfg.socketPath) {
      opts.socketPath = cfg.socketPath;
    } else {
      opts.host = cfg.host;
      opts.port = cfg.port;
    }
    pool = mysql.createPool(opts);
  }
  return pool;
}

async function query(sql, params) {
  const p = getPool();
  const [rows] = await p.execute(sql, params);
  return rows;
}

module.exports = { getPool, query };
