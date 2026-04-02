const { TRANSACTION_TYPE } = require("@repo/types");
const { plans, subscriptions, credits, transactions, coupons, creditPurchases } = require("@repo/db");
const { getStripe } = require("./stripeClient");

async function handleCheckoutSessionCompleted(session) {
  const stripe = getStripe();
  const userId = Number(session.metadata?.userId);
  const checkoutKind = session.metadata?.checkoutKind;

  if (!userId) return;

  if (checkoutKind === "credits_purchase") {
    const creditsAmount = Number(session.metadata?.creditsAmount || process.env.CREDITS_PER_PACK || 100);
    const amountTotal = session.amount_total != null ? session.amount_total / 100 : 0;
    await credits.addBalance(userId, creditsAmount);
    await creditPurchases.create({
      userId,
      creditsAdded: creditsAmount,
      amount: amountTotal,
    });
    const pi = session.payment_intent;
    await transactions.create({
      userId,
      amount: amountTotal,
      type: TRANSACTION_TYPE.CREDITS,
      stripePaymentIntentId: typeof pi === "string" ? pi : pi?.id,
    });
    return;
  }

  if (checkoutKind === "subscription" && session.mode === "subscription") {
    const planId = Number(session.metadata?.planId);
    const subscriptionId =
      typeof session.subscription === "string" ? session.subscription : session.subscription?.id;

    if (!subscriptionId || !planId) return;

    const sub = await stripe.subscriptions.retrieve(subscriptionId, {
      expand: ["latest_invoice", "latest_invoice.payment_intent"],
    });

    const plan = await plans.findById(planId);
    if (!plan) return;

    const end = sub.current_period_end ? new Date(sub.current_period_end * 1000) : null;
    const start = sub.current_period_start ? new Date(sub.current_period_start * 1000) : null;

    await subscriptions.upsertFromStripe({
      userId,
      planId,
      stripeSubscriptionId: sub.id,
      status: sub.status,
      startDate: start,
      endDate: end,
      autoRenew: !sub.cancel_at_period_end,
    });

    await credits.addBalance(userId, plan.credits);

    const amount =
      session.amount_total != null
        ? session.amount_total / 100
        : (sub.latest_invoice?.amount_paid != null ? sub.latest_invoice.amount_paid / 100 : 0);

    const piId =
      typeof sub.latest_invoice?.payment_intent === "string"
        ? sub.latest_invoice.payment_intent
        : sub.latest_invoice?.payment_intent?.id;

    await transactions.create({
      userId,
      amount,
      type: TRANSACTION_TYPE.SUBSCRIPTION,
      stripePaymentIntentId: piId || null,
    });

    const couponIdMeta = session.metadata?.couponId;
    if (couponIdMeta) {
      await coupons.recordRedemption(userId, Number(couponIdMeta));
    }
  }
}

async function handleInvoicePaymentSucceeded(invoice) {
  if (!invoice.subscription) return;

  const billingReason = invoice.billing_reason;
  if (billingReason !== "subscription_cycle") return;

  const stripe = getStripe();
  const sub = await stripe.subscriptions.retrieve(
    typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription.id
  );

  const userId = Number(sub.metadata?.userId);
  const planId = Number(sub.metadata?.planId);
  if (!userId || !planId) return;

  const plan = await plans.findById(planId);
  if (!plan) return;

  const end = sub.current_period_end ? new Date(sub.current_period_end * 1000) : null;

  await subscriptions.updateDatesByStripeId(sub.id, {
    endDate: end,
    status: sub.status,
  });

  await credits.addBalance(userId, plan.credits);

  const amount = invoice.amount_paid != null ? invoice.amount_paid / 100 : 0;
  const piId =
    typeof invoice.payment_intent === "string" ? invoice.payment_intent : invoice.payment_intent?.id;

  await transactions.create({
    userId,
    amount,
    type: TRANSACTION_TYPE.RENEWAL,
    stripePaymentIntentId: piId || null,
  });
}

module.exports = {
  handleCheckoutSessionCompleted,
  handleInvoicePaymentSucceeded,
};
