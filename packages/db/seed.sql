USE subscription_app;

-- IMPORTANT: stripe_price_id values below are NOT valid in Stripe — checkout will fail until you
-- replace each with a real recurring Price ID from Stripe Dashboard (Test mode) + UPDATE plans.
-- See README "Stripe Price IDs" and packages/db/update-stripe-price-ids.example.sql
INSERT INTO plans (name, duration_type, price, credits, stripe_price_id) VALUES
('Starter', '6_month', 29.99, 100, 'price_REPLACE_6M_STARTER'),
('Pro', '6_month', 59.99, 300, 'price_REPLACE_6M_PRO'),
('Enterprise', '6_month', 99.99, 800, 'price_REPLACE_6M_ENT'),
('Starter', '1_year', 49.99, 250, 'price_REPLACE_1Y_STARTER'),
('Pro', '1_year', 99.99, 700, 'price_REPLACE_1Y_PRO'),
('Enterprise', '1_year', 179.99, 1800, 'price_REPLACE_1Y_ENT');

-- DB-driven sale (is_black_friday = 1 triggers automatic checkout discount; first invoice only)
-- Window uses server local date: starts Thursday 2026-04-02, runs one week (adjust as needed)
INSERT INTO discounts (name, type, value, is_black_friday, active, start_date, end_date) VALUES
('Launch Sale 25%', 'percentage', 25.00, 1, 1, '2026-04-02 00:00:00', '2026-04-09 23:59:59');

INSERT INTO coupons (code, discount_percentage, active, expires_at) VALUES
('WELCOME10', 10.00, 1, NULL);
