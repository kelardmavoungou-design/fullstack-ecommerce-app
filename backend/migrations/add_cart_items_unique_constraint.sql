-- Migration pour ajouter une contrainte unique sur (cart_id, product_id) dans cart_items
-- Cela permet de regrouper automatiquement les produits identiques dans le panier

-- Supprimer les doublons existants avant d'ajouter la contrainte
-- (Garder l'entrée avec la plus grande quantité)
DELETE t1 FROM cart_items t1
INNER JOIN cart_items t2 
WHERE t1.id < t2.id 
  AND t1.cart_id = t2.cart_id 
  AND t1.product_id = t2.product_id;

-- Mettre à jour les quantités en fusionnant les doublons restants
UPDATE cart_items ci1
JOIN (
    SELECT cart_id, product_id, SUM(quantity) as total_quantity, MIN(id) as min_id
    FROM cart_items
    GROUP BY cart_id, product_id
    HAVING COUNT(*) > 1
) ci2 ON ci1.cart_id = ci2.cart_id AND ci1.product_id = ci2.product_id
SET ci1.quantity = ci2.total_quantity
WHERE ci1.id = ci2.min_id;

-- Supprimer les doublons après la fusion
DELETE ci1 FROM cart_items ci1
INNER JOIN cart_items ci2 
WHERE ci1.id > ci2.id 
  AND ci1.cart_id = ci2.cart_id 
  AND ci1.product_id = ci2.product_id;

-- Ajouter la contrainte unique
ALTER TABLE cart_items 
ADD UNIQUE KEY cart_product_unique (cart_id, product_id);

