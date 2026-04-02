-- After creating recurring Prices in Stripe Dashboard (Test mode), paste real IDs here
-- and run: mysql -u root -p subscription_app < packages/db/update-stripe-price-ids.example.sql
-- (Or run each UPDATE in your SQL client.)

USE subscription_app;

-- Example — replace price_1abc... with your actual Price IDs (one per plan row)
UPDATE plans SET stripe_price_id = 'price_1YOUR_6M_STARTER' WHERE name = 'Starter' AND duration_type = '6_month';
UPDATE plans SET stripe_price_id = 'price_1YOUR_6M_PRO'     WHERE name = 'Pro'     AND duration_type = '6_month';
UPDATE plans SET stripe_price_id = 'price_1YOUR_6M_ENT'    WHERE name = 'Enterprise' AND duration_type = '6_month';
UPDATE plans SET stripe_price_id = 'price_1YOUR_1Y_STARTER' WHERE name = 'Starter' AND duration_type = '1_year';
UPDATE plans SET stripe_price_id = 'price_1YOUR_1Y_PRO'    WHERE name = 'Pro'     AND duration_type = '1_year';
UPDATE plans SET stripe_price_id = 'price_1YOUR_1Y_ENT'    WHERE name = 'Enterprise' AND duration_type = '1_year';
