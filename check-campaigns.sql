-- Vérifier toutes les campagnes et leur statut
SELECT 
    id,
    title,
    status,
    payment_status,
    start_date,
    end_date,
    total_budget,
    spent_budget,
    CASE 
        WHEN status = 'active' AND start_date <= NOW() AND end_date >= NOW() THEN '✅ ACTIVE'
        WHEN status = 'pending' THEN '⏳ EN ATTENTE'
        WHEN status = 'approved' THEN '👍 APPROUVÉE (pas encore active)'
        WHEN status = 'rejected' THEN '❌ REJETÉE'
        WHEN status = 'draft' THEN '📝 BROUILLON'
        WHEN status = 'paused' THEN '⏸️ EN PAUSE'
        WHEN status = 'expired' THEN '⌛ EXPIRÉE'
        ELSE status
    END as etat_complet
FROM ad_campaign
ORDER BY created_at DESC;

-- Vérifier combien de publicités (ads) existent pour chaque campagne
SELECT 
    ac.id as campaign_id,
    ac.title as campaign_title,
    ac.status as campaign_status,
    COUNT(a.id) as nombre_pubs
FROM ad_campaign ac
LEFT JOIN ad a ON a.campaign_id = ac.id
GROUP BY ac.id, ac.title, ac.status
ORDER BY ac.created_at DESC;

-- Voir les campagnes qui n'ont PAS de publicités créées
SELECT 
    id,
    title,
    status,
    'Aucune pub créée' as probleme
FROM ad_campaign
WHERE id NOT IN (SELECT DISTINCT campaign_id FROM ad WHERE campaign_id IS NOT NULL)
ORDER BY created_at DESC;
