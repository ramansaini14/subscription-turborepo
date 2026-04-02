/**
 * Shared configuration readers. Values come from process.env (load dotenv in app entry).
 */

function requireEnv(name) {
  const v = process.env[name];
  if (v === undefined || v === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

function getDbConfig() {
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: requireEnv("DB_USER"),
    password: requireEnv("DB_PASSWORD"),
    database: requireEnv("DB_NAME"),
    socketPath: process.env.DB_SOCKET || undefined,
  };
}

function getStripeSecrets() {
  return {
    secretKey: requireEnv("STRIPE_SECRET_KEY"),
    webhookSecret: requireEnv("STRIPE_WEBHOOK_SECRET"),
  };
}

function getJwtSecret() {
  return requireEnv("JWT_SECRET");
}

function getAppUrl() {
  return process.env.APP_URL || "http://localhost:5173";
}

function getApiUrl() {
  return process.env.API_URL || "http://localhost:3001";
}

/** Optional: required only when using admin sale routes */
function getAdminSecret() {
  return process.env.ADMIN_SECRET || "";
}

module.exports = {
  requireEnv,
  getDbConfig,
  getStripeSecrets,
  getJwtSecret,
  getAppUrl,
  getApiUrl,
  getAdminSecret,
};
