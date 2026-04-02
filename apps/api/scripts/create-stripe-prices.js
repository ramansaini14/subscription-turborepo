#!/usr/bin/env node
/**
 * Creates 6 recurring Prices in Stripe (Test mode key) matching seed.sql amounts,
 * then prints SQL UPDATEs or applies them with --apply.
 *
 * Usage:
 *   cd apps/api && node scripts/create-stripe-prices.js
 *   cd apps/api && node scripts/create-stripe-prices.js --apply
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const Stripe = require("stripe");
const mysql = require("mysql2/promise");
const { getDbConfig } = require("@repo/config");

const PLANS = [
  { name: "Starter", duration_type: "6_month", amountCents: 2999 },
  { name: "Pro", duration_type: "6_month", amountCents: 5999 },
  { name: "Enterprise", duration_type: "6_month", amountCents: 9999 },
  { name: "Starter", duration_type: "1_year", amountCents: 4999 },
  { name: "Pro", duration_type: "1_year", amountCents: 9999 },
  { name: "Enterprise", duration_type: "1_year", amountCents: 17999 },
];

function recurringFor(durationType) {
  if (durationType === "6_month") {
    return { interval: "month", interval_count: 6 };
  }
  if (durationType === "1_year") {
    return { interval: "year", interval_count: 1 };
  }
  throw new Error(`Unknown duration_type: ${durationType}`);
}

async function main() {
  const apply = process.argv.includes("--apply");
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret || secret.includes("your_")) {
    console.error("Set STRIPE_SECRET_KEY in apps/api/.env (Stripe test secret: sk_test_...).");
    process.exit(1);
  }

  const stripe = new Stripe(secret);

  const results = [];
  for (const plan of PLANS) {
    const product = await stripe.products.create({
      name: `Subscription — ${plan.name} (${plan.duration_type})`,
      metadata: {
        app: "subscription_app",
        tier: plan.name,
        duration: plan.duration_type,
      },
    });
    const price = await stripe.prices.create({
      product: product.id,
      currency: "usd",
      unit_amount: plan.amountCents,
      recurring: recurringFor(plan.duration_type),
    });
    results.push({
      ...plan,
      stripe_price_id: price.id,
      product_id: product.id,
    });
    console.error(`Created ${plan.name} ${plan.duration_type} → ${price.id}`);
  }

  console.log("\n-- Run in MySQL (subscription_app):\n");
  for (const r of results) {
    const nameEsc = r.name.replace(/'/g, "''");
    console.log(
      `UPDATE plans SET stripe_price_id = '${r.stripe_price_id}' WHERE name = '${nameEsc}' AND duration_type = '${r.duration_type}';`
    );
  }

  if (!apply) {
    console.log("\n(Dry run — no DB writes. Pass --apply to update `plans` via mysql2.)");
    return;
  }

  const cfg = getDbConfig();
  const opts = {
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
  };
  if (cfg.socketPath) {
    opts.socketPath = cfg.socketPath;
  } else {
    opts.host = cfg.host;
    opts.port = cfg.port;
  }

  const conn = await mysql.createConnection(opts);
  try {
    for (const r of results) {
      const [res] = await conn.execute(
        "UPDATE plans SET stripe_price_id = ? WHERE name = ? AND duration_type = ?",
        [r.stripe_price_id, r.name, r.duration_type]
      );
      if (res.affectedRows !== 1) {
        console.warn(
          `Warning: expected 1 row updated for ${r.name} ${r.duration_type}, got ${res.affectedRows}`
        );
      }
    }
    console.log("\nDatabase updated.");
  } finally {
    await conn.end();
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
