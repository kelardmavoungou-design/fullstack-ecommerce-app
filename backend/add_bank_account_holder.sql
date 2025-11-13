-- Script SQL pour ajouter le champ bank_account_holder à la table users
-- Exécutez ce script dans votre base de données MySQL

USE sombago;

-- Vérifier si la colonne existe déjà
SET @col_exists = 0;
SELECT COUNT(*) INTO @col_exists 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_SCHEMA = DATABASE() 
  AND TABLE_NAME = 'users' 
  AND COLUMN_NAME = 'bank_account_holder';

-- Ajouter la colonne si elle n'existe pas
SET @query = IF(@col_exists = 0,
  'ALTER TABLE `users` ADD COLUMN `bank_account_holder` VARCHAR(100) NULL AFTER `bank_provider`',
  'SELECT "La colonne bank_account_holder existe déjà" AS message');

PREPARE stmt FROM @query;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Vérification
SELECT 
  COLUMN_NAME,
  DATA_TYPE,
  CHARACTER_MAXIMUM_LENGTH,
  IS_NULLABLE,
  COLUMN_DEFAULT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME = 'users'
  AND COLUMN_NAME IN ('bank_account', 'bank_name', 'bank_provider', 'bank_account_holder', 'bank_verified')
ORDER BY ORDINAL_POSITION;
