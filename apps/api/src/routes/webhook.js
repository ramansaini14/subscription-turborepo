const express = require("express");
const { getStripeSecrets } = require("@repo/config");
const { getStripe } = require("../services/stripeClient");
const {
  handleCheckoutSessionCompleted,
  handleInvoicePaymentSucceeded,
} = require("../services/webhookHandlers");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const { webhookSecret } = getStripeSecrets();
    const stripe = getStripe();
    const sig = req.headers["stripe-signature"];
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
      err.status = 400;
      return next(err);
    }

    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(event.data.object);
        break;
      case "invoice.payment_succeeded":
        await handleInvoicePaymentSucceeded(event.data.object);
        break;
      default:
        break;
    }

    res.json({ received: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
