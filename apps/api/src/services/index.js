/**
 * Integration services (Stripe checkout, webhooks, discounts). Import from here in other backends.
 */
const stripeClient = require("./stripeClient");
const stripeCustomer = require("./stripeCustomer");
const checkoutSession = require("./checkoutSession");
const discountEngine = require("./discountEngine");
const webhookHandlers = require("./webhookHandlers");

module.exports = {
  ...stripeClient,
  ...stripeCustomer,
  ...checkoutSession,
  ...discountEngine,
  ...webhookHandlers,
};
