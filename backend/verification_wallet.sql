-- ════════════════════════════════════════════════════════════════
-- 🔍 SCRIPT DE VÉRIFICATION DU SYSTÈME WALLET VENDEUR
-- Date: 23 Janvier 2025
-- Version: 1.0.0
-- ════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────
-- 1. VÉRIFIER LA STRUCTURE DES TABLES
-- ────────────────────────────────────────────────────────────────

SELECT 'Vérification de la structure des tables' as Check_Type;

-- Vérifier table wallet_balances
SELECT 
  'wallet_balances' as Table_Name,
  COUNT(*) as Record_Count
FROM wallet_balances;

-- Vérifier table wallet_transactions
SELECT 
  'wallet_transactions' as Table_Name,
  COUNT(*) as Record_Count
FROM wallet_transactions;

-- ────────────────────────────────────────────────────────────────
-- 2. ÉTAT DES WALLETS VENDEURS
-- ────────────────────────────────────────────────────────────────

SELECT 'État des Wallets Vendeurs' as Check_Type;

SELECT 
  u.id as Vendeur_ID,
  u.full_name as Nom,
  u.email as Email,
  wb.balance as Solde_Total,
  wb.available_balance as Disponible,
  wb.pending_balance as En_Attente,
  wb.currency as Devise,
  wb.updated_at as Derniere_MAJ
FROM users u
JOIN roles r ON u.role_id = r.id
LEFT JOIN wallet_balances wb ON u.id = wb.user_id
WHERE r.name = 'seller'
ORDER BY u.id;

-- ────────────────────────────────────────────────────────────────
-- 3. INCOHÉRENCES POTENTIELLES
-- ────────────────────────────────────────────────────────────────

SELECT 'Vérification des Incohérences' as Check_Type;

-- Soldes négatifs (anomalie)
SELECT 
  'Soldes négatifs' as Anomalie_Type,
  user_id,
  balance,
  available_balance,
  pending_balance
FROM wallet_balances 
WHERE available_balance < 0 OR pending_balance < 0;

-- Balance total != (available + pending)
SELECT 
  'Balance incorrecte' as Anomalie_Type,
  user_id,
  balance as Balance_Enregistree,
  (available_balance + pending_balance) as Balance_Calculee,
  (balance - (available_balance + pending_balance)) as Difference
FROM wallet_balances
WHERE ABS(balance - (available_balance + pending_balance)) > 0.01;

-- Différences entre Prisma (users.wallet_balance) et MySQL (wallet_balances.balance)
SELECT 
  'Désynchronisation Prisma/MySQL' as Anomalie_Type,
  u.id as Vendeur_ID,
  u.full_name as Nom,
  u.wallet_balance as Prisma_Balance,
  COALESCE(wb.balance, 0) as MySQL_Balance,
  (u.wallet_balance - COALESCE(wb.balance, 0)) as Difference
FROM users u
JOIN roles r ON u.role_id = r.id
LEFT JOIN wallet_balances wb ON u.id = wb.user_id
WHERE r.name = 'seller'
AND ABS(u.wallet_balance - COALESCE(wb.balance, 0)) > 0.01;

-- ────────────────────────────────────────────────────────────────
-- 4. STATISTIQUES DES TRANSACTIONS
-- ────────────────────────────────────────────────────────────────

SELECT 'Statistiques des Transactions' as Check_Type;

-- Transactions par type
SELECT 
  transaction_type as Type,
  COUNT(*) as Nombre,
  SUM(amount) as Total_Montant,
  AVG(amount) as Montant_Moyen,
  MIN(amount) as Montant_Min,
  MAX(amount) as Montant_Max
FROM wallet_transactions
GROUP BY transaction_type
ORDER BY Total_Montant DESC;

-- Transactions par statut
SELECT 
  status as Statut,
  COUNT(*) as Nombre,
  SUM(amount) as Total_Montant
FROM wallet_transactions
GROUP BY status;

-- Transactions récentes (dernières 24h)
SELECT 
  'Dernières 24h' as Periode,
  COUNT(*) as Nombre_Transactions,
  SUM(amount) as Total_Montant
FROM wallet_transactions
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR);

-- ────────────────────────────────────────────────────────────────
-- 5. TRANSACTIONS PAR VENDEUR
-- ────────────────────────────────────────────────────────────────

SELECT 'Transactions par Vendeur' as Check_Type;

SELECT 
  u.id as Vendeur_ID,
  u.full_name as Nom,
  COUNT(wt.id) as Nombre_Transactions,
  SUM(CASE WHEN wt.transaction_type = 'credit' THEN wt.amount ELSE 0 END) as Total_Credits,
  SUM(CASE WHEN wt.transaction_type = 'withdrawal' THEN wt.amount ELSE 0 END) as Total_Retraits,
  SUM(CASE WHEN wt.transaction_type = 'commission' THEN wt.amount ELSE 0 END) as Total_Commissions
FROM users u
JOIN roles r ON u.role_id = r.id
LEFT JOIN wallet_transactions wt ON u.id = wt.user_id
WHERE r.name = 'seller'
GROUP BY u.id, u.full_name
ORDER BY Total_Credits DESC;

-- ────────────────────────────────────────────────────────────────
-- 6. COMMANDES ET LEURS STATUTS
-- ────────────────────────────────────────────────────────────────

SELECT 'État des Commandes' as Check_Type;

-- Commandes payées non livrées
SELECT 
  'Commandes payées non livrées' as Type,
  COUNT(*) as Nombre,
  SUM(o.total) as Total_Montant
FROM orders o
WHERE o.status IN ('paid', 'assigned', 'processing')
AND (o.is_delivered IS NULL OR o.is_delivered = false);

-- Commandes livrées
SELECT 
  'Commandes livrées' as Type,
  COUNT(*) as Nombre,
  SUM(o.total) as Total_Montant
FROM orders o
WHERE o.status = 'delivered' OR o.is_delivered = true;

-- ────────────────────────────────────────────────────────────────
-- 7. VÉRIFICATION DES FONDS PENDING
-- ────────────────────────────────────────────────────────────────

SELECT 'Vérification Fonds Pending' as Check_Type;

-- Vendeurs avec fonds en attente
SELECT 
  u.id as Vendeur_ID,
  u.full_name as Nom,
  wb.pending_balance as Fonds_En_Attente,
  COUNT(DISTINCT o.id) as Commandes_Non_Livrees
FROM users u
JOIN roles r ON u.role_id = r.id
LEFT JOIN wallet_balances wb ON u.id = wb.user_id
LEFT JOIN shops s ON u.id = s.seller_id
LEFT JOIN products p ON s.id = p.shop_id
LEFT JOIN order_items oi ON p.id = oi.product_id
LEFT JOIN orders o ON oi.order_id = o.id AND o.status IN ('paid', 'assigned', 'processing')
WHERE r.name = 'seller'
AND wb.pending_balance > 0
GROUP BY u.id, u.full_name, wb.pending_balance
ORDER BY wb.pending_balance DESC;

-- ────────────────────────────────────────────────────────────────
-- 8. HISTORIQUE DES LIVRAISONS COMPLÉTÉES
-- ────────────────────────────────────────────────────────────────

SELECT 'Livraisons Complétées' as Check_Type;

SELECT 
  d.id as Livraison_ID,
  o.id as Commande_ID,
  o.total as Montant,
  o.status as Statut_Commande,
  d.status as Statut_Livraison,
  d.delivered_at as Date_Livraison,
  u.full_name as Livreur
FROM deliveries d
JOIN orders o ON d.order_id = o.id
LEFT JOIN users u ON d.delivery_person_id = u.id
WHERE d.status = 'livré'
ORDER BY d.delivered_at DESC
LIMIT 10;

-- ────────────────────────────────────────────────────────────────
-- 9. TRANSACTIONS DE RELEASE (LIVRAISON COMPLÉTÉE)
-- ────────────────────────────────────────────────────────────────

SELECT 'Transactions de Release' as Check_Type;

SELECT 
  wt.id as Transaction_ID,
  wt.user_id as Vendeur_ID,
  u.full_name as Nom_Vendeur,
  wt.amount as Montant,
  wt.description as Description,
  wt.created_at as Date,
  JSON_EXTRACT(wt.metadata, '$.order_id') as Commande_ID,
  JSON_EXTRACT(wt.metadata, '$.available_balance_after') as Balance_Disponible_Apres
FROM wallet_transactions wt
JOIN users u ON wt.user_id = u.id
WHERE wt.payment_method = 'delivery_release'
ORDER BY wt.created_at DESC
LIMIT 10;

-- ────────────────────────────────────────────────────────────────
-- 10. RÉSUMÉ GLOBAL
-- ────────────────────────────────────────────────────────────────

SELECT 'Résumé Global du Système Wallet' as Check_Type;

SELECT 
  (SELECT COUNT(*) FROM wallet_balances) as Total_Wallets,
  (SELECT COUNT(*) FROM wallet_transactions) as Total_Transactions,
  (SELECT SUM(balance) FROM wallet_balances) as Total_Balances,
  (SELECT SUM(available_balance) FROM wallet_balances) as Total_Disponible,
  (SELECT SUM(pending_balance) FROM wallet_balances) as Total_En_Attente,
  (SELECT COUNT(*) FROM users u JOIN roles r ON u.role_id = r.id WHERE r.name = 'seller') as Total_Vendeurs,
  (SELECT COUNT(*) FROM orders WHERE status = 'paid') as Commandes_Payees,
  (SELECT COUNT(*) FROM orders WHERE status = 'delivered') as Commandes_Livrees;

-- ────────────────────────────────────────────────────────────────
-- 11. ALERTES ET RECOMMANDATIONS
-- ────────────────────────────────────────────────────────────────

SELECT 'Alertes et Recommandations' as Check_Type;

-- Vendeurs sans wallet
SELECT 
  '⚠️ Vendeurs sans wallet' as Alerte,
  u.id as Vendeur_ID,
  u.full_name as Nom,
  u.email as Email
FROM users u
JOIN roles r ON u.role_id = r.id
LEFT JOIN wallet_balances wb ON u.id = wb.user_id
WHERE r.name = 'seller'
AND wb.user_id IS NULL;

-- Wallets avec pending_balance mais aucune commande non livrée
SELECT 
  '⚠️ Pending sans commande' as Alerte,
  wb.user_id as Vendeur_ID,
  u.full_name as Nom,
  wb.pending_balance as Pending
FROM wallet_balances wb
JOIN users u ON wb.user_id = u.id
WHERE wb.pending_balance > 0
AND NOT EXISTS (
  SELECT 1 
  FROM orders o
  JOIN order_items oi ON o.id = oi.order_id
  JOIN products p ON oi.product_id = p.id
  JOIN shops s ON p.shop_id = s.id
  WHERE s.seller_id = wb.user_id
  AND o.status IN ('paid', 'assigned', 'processing')
);

-- Transactions en statut pending depuis plus de 24h
SELECT 
  '⚠️ Transactions pending longtemps' as Alerte,
  wt.id as Transaction_ID,
  wt.user_id as Vendeur_ID,
  u.full_name as Nom,
  wt.amount as Montant,
  wt.description as Description,
  wt.created_at as Date,
  TIMESTAMPDIFF(HOUR, wt.created_at, NOW()) as Heures_Pending
FROM wallet_transactions wt
JOIN users u ON wt.user_id = u.id
WHERE wt.status = 'pending'
AND wt.created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR);

-- ════════════════════════════════════════════════════════════════
-- FIN DU SCRIPT DE VÉRIFICATION
-- ════════════════════════════════════════════════════════════════
