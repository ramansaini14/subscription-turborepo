const { getAdminSecret } = require("@repo/config");

function adminAuth(req, res, next) {
  const expected = getAdminSecret();
  if (!expected) {
    return res.status(503).json({ error: "Admin is not configured (set ADMIN_SECRET)" });
  }
  const key = req.headers["x-admin-key"];
  if (!key || key !== expected) {
    return res.status(401).json({ error: "Invalid admin key" });
  }
  return next();
}

module.exports = { adminAuth };
