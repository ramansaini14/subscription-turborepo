-- Run against subscription_app when you want the sale live *today* (not waiting until tomorrow).
-- Activates all black-friday-flagged discount rows and sets the window from today through +7 days.

USE subscription_app;

UPDATE discounts
SET
  active = 1,
  start_date = CURDATE(),
  end_date = DATE_ADD(CURDATE(), INTERVAL 7 DAY)
WHERE is_black_friday = 1;
