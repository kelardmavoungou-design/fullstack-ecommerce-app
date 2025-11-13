-- Vérifier les livraisons avec statut NULL ou vide
SELECT id, order_id, delivery_person_id, status, assigned_at 
FROM deliveries 
WHERE status IS NULL OR status = '';

-- Mettre à jour les livraisons avec statut NULL ou vide vers 'en_attente'
UPDATE deliveries 
SET status = 'en_attente' 
WHERE status IS NULL OR status = '';

-- Vérifier la structure de la colonne status
DESCRIBE deliveries;

-- Modifier la colonne status pour avoir une valeur par défaut
ALTER TABLE deliveries 
MODIFY COLUMN status VARCHAR(50) NOT NULL DEFAULT 'en_attente';
