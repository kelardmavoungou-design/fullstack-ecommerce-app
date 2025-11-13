-- Migration pour créer la table des avertissements
-- Table: warnings

-- ÉTAPE 1: Vérifier quelle est la structure actuelle de votre base
-- Exécutez d'abord: SHOW TABLES LIKE '%user%';

-- ÉTAPE 2: Créer la table warnings (sans FOREIGN KEY pour éviter les erreurs)
CREATE TABLE IF NOT EXISTS warnings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  admin_id INT NOT NULL,
  reason TEXT NOT NULL,
  dispute_id VARCHAR(100) NULL,
  dispute_type VARCHAR(50) NULL,
  reported_by VARCHAR(100) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_user_id (user_id),
  INDEX idx_admin_id (admin_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

