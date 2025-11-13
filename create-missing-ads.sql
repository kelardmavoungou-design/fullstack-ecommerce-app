-- Script pour créer les publicités manquantes pour les campagnes approuvées

-- D'abord, vérifier quelles campagnes n'ont pas de publicités
SELECT 
    ac.id,
    ac.title,
    ac.status,
    COUNT(a.id) as nombre_pubs
FROM ad_campaign ac
LEFT JOIN ad a ON a.campaign_id = ac.id
GROUP BY ac.id, ac.title, ac.status
HAVING COUNT(a.id) = 0;

-- Créer 5 publicités pour chaque campagne qui n'en a pas
-- Remplacez {CAMPAIGN_ID} par l'ID de votre campagne "PROMO?"
-- Remplacez {SHOP_ID} par l'ID de la boutique
-- Répétez pour chaque campagne

-- Pour la campagne "PROMO?" (exemple avec campaign_id = 3)
INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT(title, ' - Offre Principale') as title,
    CONCAT('Découvrez ', title, ' - Offres exceptionnelles!') as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'PROMO?' 
LIMIT 1;

INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT('🎁 ', title) as title,
    CONCAT('Ne manquez pas ', title, '!') as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'PROMO?' 
LIMIT 1;

INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT('🔥 ', title, ' - Offre Limitée') as title,
    CONCAT('Profitez de ', title, ' maintenant!') as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'PROMO?' 
LIMIT 1;

INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT('⚡ ', title, ' - Flash Sale') as title,
    CONCAT('Vente flash: ', title, '!') as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'PROMO?' 
LIMIT 1;

INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT('🎯 ', title, ' - Spécial') as title,
    CONCAT('Offre spéciale: ', title) as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'PROMO?' 
LIMIT 1;

-- Pour la campagne "FATIGUEEE"
INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT(title, ' - Offre Principale') as title,
    CONCAT('Découvrez ', title, ' - Offres exceptionnelles!') as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'FATIGUEEE' 
LIMIT 1;

INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT('🎁 ', title) as title,
    CONCAT('Ne manquez pas ', title, '!') as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'FATIGUEEE' 
LIMIT 1;

INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT('🔥 ', title, ' - Offre Limitée') as title,
    CONCAT('Profitez de ', title, ' maintenant!') as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'FATIGUEEE' 
LIMIT 1;

INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT('⚡ ', title, ' - Flash Sale') as title,
    CONCAT('Vente flash: ', title, '!') as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'FATIGUEEE' 
LIMIT 1;

INSERT INTO ad (campaign_id, title, content, image, target_url, placement, status, is_active, created_at, updated_at)
SELECT 
    id as campaign_id,
    CONCAT('🎯 ', title, ' - Spécial') as title,
    CONCAT('Offre spéciale: ', title) as content,
    image as image,
    CONCAT('http://localhost:5173/shop/', shop_id) as target_url,
    'home' as placement,
    CASE WHEN status = 'active' THEN 'active' ELSE 'pending' END as status,
    CASE WHEN status = 'active' THEN 1 ELSE 0 END as is_active,
    NOW() as created_at,
    NOW() as updated_at
FROM ad_campaign 
WHERE title = 'FATIGUEEE' 
LIMIT 1;

-- Vérifier le résultat
SELECT 
    ac.id,
    ac.title as campagne,
    ac.status as statut_campagne,
    COUNT(a.id) as nombre_pubs,
    SUM(CASE WHEN a.is_active = 1 THEN 1 ELSE 0 END) as pubs_actives
FROM ad_campaign ac
LEFT JOIN ad a ON a.campaign_id = ac.id
GROUP BY ac.id, ac.title, ac.status
ORDER BY ac.title;
