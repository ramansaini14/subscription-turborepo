const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("@repo/config");

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    const err = new Error("Unauthorized");
    err.status = 401;
    return next(err);
  }
  const token = header.slice("Bearer ".length);
  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = { id: payload.sub, email: payload.email };
    return next();
  } catch {
    const err = new Error("Invalid token");
    err.status = 401;
    return next(err);
  }
}

module.exports = { authMiddleware };
