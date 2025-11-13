-- Script pour vérifier et ajouter des prix promotionnels

-- 1. Vérifier les produits qui ont déjà un prix promotionnel
SELECT 
    id, 
    name, 
    price, 
    promotionalPrice,
    CASE 
        WHEN promotionalPrice IS NOT NULL AND promotionalPrice > 0 THEN '✓ A une promotion'
        ELSE '✗ Pas de promotion'
    END as status
FROM products
ORDER BY id
LIMIT 20;

-- 2. Ajouter des prix promotionnels à quelques produits (20% de réduction)
-- Modifier les IDs selon vos besoins
UPDATE products 
SET promotionalPrice = ROUND(price * 0.80, 2)
WHERE id IN (1, 2, 3, 4, 5, 6, 7, 8)
AND (promotionalPrice IS NULL OR promotionalPrice = 0);

-- 3. Vérifier les modifications
SELECT 
    id, 
    name, 
    price as 'Prix Normal', 
    promotionalPrice as 'Prix Promo',
    CONCAT(ROUND(((price - promotionalPrice) / price) * 100, 0), '%') as 'Réduction'
FROM products
WHERE promotionalPrice IS NOT NULL AND promotionalPrice > 0
ORDER BY id
LIMIT 10;
