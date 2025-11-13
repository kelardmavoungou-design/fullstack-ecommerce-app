-- Add bank_account_holder column to users table
ALTER TABLE `users` ADD COLUMN `bank_account_holder` VARCHAR(100) NULL AFTER `bank_provider`;
