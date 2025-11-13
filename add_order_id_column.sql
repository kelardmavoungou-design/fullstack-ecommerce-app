-- Script SQL pour ajouter la colonne order_id à la table admin_reports
-- Ce script doit être exécuté dans votre base de données MySQL

ALTER TABLE admin_reports 
ADD COLUMN order_id INT NULL AFTER target_id;

-- Commentaire: 
-- Cette colonne permettra de stocker l'ID de la commande associée au signalement
-- pour que l'administrateur puisse facilement accéder aux détails de la commande

