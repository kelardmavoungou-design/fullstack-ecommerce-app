-- Fix delivery status enum to include 'livré' and 'échoué' values
-- This resolves the error: Invalid value for argument `status`. Expected deliveries_status.

-- First, check if the values already exist
-- ALTER TYPE deliveries_status ADD VALUE IF NOT EXISTS 'livré';
-- ALTER TYPE deliveries_status ADD VALUE IF NOT EXISTS 'échoué';

-- Since MySQL doesn't support ALTER TYPE, we need to modify the column directly
-- We'll use MODIFY COLUMN to update the enum

ALTER TABLE `deliveries` 
MODIFY COLUMN `status` ENUM(
  'en_attente',
  'collecte_en_cours', 
  'en_route',
  'livré',
  'échoué',
  'en_attente_approbation_vendeur'
) NOT NULL DEFAULT 'en_attente';
