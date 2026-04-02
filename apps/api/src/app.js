const express = require("express");
const cors = require("cors");
const webhookRouter = require("./routes/webhook");
const authRouter = require("./routes/auth");
const plansRouter = require("./routes/plans");
const checkoutRouter = require("./routes/checkout");
const couponRouter = require("./routes/coupon");
const creditsRouter = require("./routes/credits");
const subscriptionRouter = require("./routes/subscription");
const adminRouter = require("./routes/admin");
const swaggerUi = require("swagger-ui-express");
const { getOpenApiSpec } = require("./swagger");
const { errorHandler } = require("./middleware/error");

const app = express();

app.use(
  "/webhook",
  express.raw({ type: "application/json" }),
  webhookRouter
);

app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());

app.use("/auth", authRouter);
app.use("/plans", plansRouter);
app.use("/create-checkout-session", checkoutRouter);
app.use("/apply-coupon", couponRouter);
app.use("/buy-credits", creditsRouter);
app.use("/subscription", subscriptionRouter);
app.use("/admin", adminRouter);

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const openApiSpec = getOpenApiSpec();
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get("/openapi.json", (_req, res) => {
  res.json(getOpenApiSpec());
});

app.use(errorHandler);

module.exports = { app };
