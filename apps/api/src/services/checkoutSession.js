const { getAppUrl } = require("@repo/config");
const { plans } = require("@repo/db");
const { getStripe } = require("./stripeClient");
const { ensureStripeCustomer } = require("./stripeCustomer");
const { resolveSubscriptionDiscount } = require("./discountEngine");

function assertConfiguredStripePriceId(priceId, context) {
  if (!priceId || typeof priceId !== "string") {
    const err = new Error(`${context}: missing stripe_price_id in database`);
    err.status = 400;
    throw err;
  }
  const id = priceId.trim();
  if (/REPLACE|replace_me|YOUR_|your_price/i.test(id)) {
    const err = new Error(
      `${context}: placeholder price ID. Run: cd apps/api && npm run stripe:seed-prices (see README), or paste real price_… IDs from Stripe Dashboard into MySQL.`
    );
    err.status = 400;
    throw err;
  }
}

function mapStripePriceError(err) {
  const msg = String(err.message || "");
  if (
    err.code === "resource_missing" ||
    msg.includes("No such price") ||
    msg.includes("No such Price")
  ) {
    const friendly = new Error(
      "Stripe rejected the Price ID. Create matching recurring Prices in Stripe Dashboard (same account/mode as STRIPE_SECRET_KEY), copy each price_… ID into the plans table, then retry."
    );
    friendly.status = 400;
    return friendly;
  }
  return err;
}

async function createStripeCouponOnce(stripe, { percentOff, name }) {
  const pct = Math.min(100, Math.max(1, Math.round(Number(percentOff))));
  return stripe.coupons.create({
    percent_off: pct,
    duration: "once",
    name: name || `Discount ${pct}%`,
  });
}

async function createSubscriptionCheckoutSession({ userId, email, planId, couponCode }) {
  const plan = await plans.findById(planId);
  if (!plan) {
    const err = new Error("Plan not found");
    err.status = 404;
    throw err;
  }

  const resolution = await resolveSubscriptionDiscount({ userId, couponCode });
  assertConfiguredStripePriceId(plan.stripe_price_id, `Plan "${plan.name}"`);

  const stripe = getStripe();
  const customerId = await ensureStripeCustomer(userId, email);

  const sessionPayload = {
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: plan.stripe_price_id, quantity: 1 }],
    success_url: `${getAppUrl()}/?checkout=success`,
    cancel_url: `${getAppUrl()}/?checkout=cancel`,
    metadata: {
      userId: String(userId),
      planId: String(planId),
      checkoutKind: "subscription",
    },
    subscription_data: {
      metadata: {
        userId: String(userId),
        planId: String(planId),
      },
    },
  };

  if (resolution.kind === "black_friday") {
    const c = await createStripeCouponOnce(stripe, {
      percentOff: resolution.percent,
      name: resolution.discountRow.name,
    });
    sessionPayload.discounts = [{ coupon: c.id }];
    sessionPayload.metadata.discountSource = "bf";
  } else if (resolution.kind === "coupon") {
    const c = await createStripeCouponOnce(stripe, {
      percentOff: resolution.percent,
      name: `Coupon ${resolution.couponRow.code}`,
    });
    sessionPayload.discounts = [{ coupon: c.id }];
    sessionPayload.metadata.discountSource = "coupon";
    sessionPayload.metadata.couponId = String(resolution.couponRow.id);
  } else {
    sessionPayload.metadata.discountSource = "none";
  }

  let session;
  try {
    session = await stripe.checkout.sessions.create(sessionPayload);
  } catch (e) {
    throw mapStripePriceError(e);
  }
  return { url: session.url, sessionId: session.id };
}

async function createCreditsCheckoutSession({ userId, email }) {
  const priceId = process.env.STRIPE_CREDITS_PRICE_ID;
  if (!priceId) {
    const err = new Error("STRIPE_CREDITS_PRICE_ID is not configured");
    err.status = 500;
    throw err;
  }
  assertConfiguredStripePriceId(priceId, "Credit pack (STRIPE_CREDITS_PRICE_ID)");
  const creditsAmount = Number(process.env.CREDITS_PER_PACK || 100);
  const stripe = getStripe();
  const customerId = await ensureStripeCustomer(userId, email);

  let session;
  try {
    session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${getAppUrl()}/?credits=success`,
      cancel_url: `${getAppUrl()}/?credits=cancel`,
      metadata: {
        userId: String(userId),
        checkoutKind: "credits_purchase",
        creditsAmount: String(creditsAmount),
      },
      payment_intent_data: {
        metadata: {
          userId: String(userId),
          creditsAmount: String(creditsAmount),
        },
      },
    });
  } catch (e) {
    throw mapStripePriceError(e);
  }

  return { url: session.url, sessionId: session.id };
}

module.exports = {
  createSubscriptionCheckoutSession,
  createCreditsCheckoutSession,
  createStripeCouponOnce,
  assertConfiguredStripePriceId,
  mapStripePriceError,
};
