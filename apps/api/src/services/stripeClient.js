const Stripe = require("stripe");
const { getStripeSecrets } = require("@repo/config");

let stripe;

function getStripe() {
  if (!stripe) {
    const { secretKey } = getStripeSecrets();
    stripe = new Stripe(secretKey);
  }
  return stripe;
}

module.exports = { getStripe };
