const fs = require("fs");
const path = require("path");

let cached;

function getOpenApiSpec() {
  if (cached) return cached;
  const filePath = path.join(__dirname, "..", "openapi.json");
  const raw = fs.readFileSync(filePath, "utf8");
  const spec = JSON.parse(raw);
  const base = process.env.OPENAPI_SERVER_URL || process.env.API_URL;
  if (base) {
    const url = String(base).replace(/\/$/, "");
    spec.servers = [{ url, description: "From OPENAPI_SERVER_URL or API_URL" }];
  }
  cached = spec;
  return spec;
}

module.exports = { getOpenApiSpec };
