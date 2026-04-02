const { users } = require("@repo/db");
const { getStripe } = require("./stripeClient");

async function ensureStripeCustomer(userId, email) {
  const user = await users.findById(userId);
  if (!user) throw new Error("User not found");
  if (user.stripe_customer_id) return user.stripe_customer_id;

  const stripe = getStripe();
  const customer = await stripe.customers.create({
    email,
    metadata: { userId: String(userId) },
  });
  await users.setStripeCustomerId(userId, customer.id);
  return customer.id;
}

module.exports = { ensureStripeCustomer };
