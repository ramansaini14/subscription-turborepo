/**
 * Shared constants and type-like shapes for JS consumers.
 */

const DURATION = {
  SIX_MONTH: "6_month",
  ONE_YEAR: "1_year",
};

const TRANSACTION_TYPE = {
  SUBSCRIPTION: "subscription",
  CREDITS: "credits",
  RENEWAL: "renewal",
};

const SUBSCRIPTION_STATUS = {
  ACTIVE: "active",
  CANCELED: "canceled",
  PAST_DUE: "past_due",
  INCOMPLETE: "incomplete",
  TRIALING: "trialing",
};

module.exports = {
  DURATION,
  TRANSACTION_TYPE,
  SUBSCRIPTION_STATUS,
};
