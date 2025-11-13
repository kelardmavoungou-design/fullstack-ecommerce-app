-- Fix NULL shop_id values in orders table before migration
-- This assigns a default shop_id (1) to orders with NULL shop_id
-- Adjust the shop_id value as needed for your data

UPDATE `orders` 
SET `shop_id` = 1 
WHERE `shop_id` IS NULL;

-- Verify the fix
SELECT COUNT(*) as null_shop_ids FROM `orders` WHERE `shop_id` IS NULL;
