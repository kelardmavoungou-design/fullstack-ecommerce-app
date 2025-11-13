const mysql = require('mysql2/promise');

async function fixExistingApprovedCampaigns() {
  console.log('🔧 FIX: Correction des campagnes approuvées existantes\n');
  
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sombango',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  try {
    const now = new Date();
    
    // 1. Trouver les campagnes approuvées avec statut incorrect
    console.log('📊 1. Recherche des campagnes à corriger...\n');
    
    const [campaignsToFix] = await pool.query(`
      SELECT 
        id,
        title,
        status,
        payment_status,
        start_date,
        end_date,
        approved_at
      FROM ad_campaigns
      WHERE approved_at IS NOT NULL
        AND payment_status = 'paid'
        AND status = 'pending'
      ORDER BY approved_at DESC
    `);

    console.log(`Trouvé: ${campaignsToFix.length} campagne(s) à corriger\n`);

    if (campaignsToFix.length === 0) {
      console.log('✅ Aucune correction nécessaire!\n');
      return;
    }

    // 2. Corriger chaque campagne
    console.log('🔧 2. Application des corrections...\n');
    
    let fixedCount = 0;
    let activatedCount = 0;
    let scheduledCount = 0;

    for (const campaign of campaignsToFix) {
      const startDate = new Date(campaign.start_date);
      const endDate = new Date(campaign.end_date);
      
      let newStatus;
      let statusLabel;
      
      // Déterminer le bon statut
      if (startDate <= now && endDate >= now) {
        // La campagne devrait être active maintenant
        newStatus = 'active';
        statusLabel = '🟢 ACTIVE';
        activatedCount++;
      } else if (startDate > now) {
        // La campagne est programmée pour le futur
        newStatus = 'approved';
        statusLabel = '🟡 APPROVED (programmée)';
        scheduledCount++;
      } else {
        // La campagne est expirée
        newStatus = 'expired';
        statusLabel = '⚫ EXPIRED';
      }

      console.log(`   🎯 Campagne "${campaign.title}":`);
      console.log(`      Statut actuel: pending`);
      console.log(`      Nouveau statut: ${newStatus} ${statusLabel}`);
      console.log(`      Début: ${campaign.start_date}`);
      console.log(`      Fin: ${campaign.end_date}`);

      // Mettre à jour le statut
      await pool.query(`
        UPDATE ad_campaigns
        SET status = ?,
            last_status_change = NOW()
        WHERE id = ?
      `, [newStatus, campaign.id]);

      fixedCount++;
      console.log(`      ✅ Corrigé!\n`);
    }

    // 3. Résumé
    console.log('\n📊 RÉSUMÉ DE LA CORRECTION\n');
    console.log('════════════════════════════════════════════════════\n');
    console.log(`✅ Total corrigé: ${fixedCount} campagne(s)`);
    console.log(`   🟢 Activées: ${activatedCount}`);
    console.log(`   🟡 Programmées: ${scheduledCount}`);
    console.log('');

    // 4. Vérification finale
    console.log('📊 Vérification finale...\n');
    
    const [activeAds] = await pool.query(`
      SELECT COUNT(*) as count
      FROM ads a
      JOIN ad_campaigns c ON a.campaign_id = c.id
      WHERE a.placement = 'home'
        AND a.is_active = 1
        AND c.status = 'active'
        AND c.start_date <= NOW()
        AND c.end_date >= NOW()
    `);

    console.log(`🎯 Publicités affichables sur la page d'accueil: ${activeAds[0].count}\n`);
    
    if (activeAds[0].count > 0) {
      console.log('🎉 SUCCESS! Les publicités sont maintenant visibles sur la page d\'accueil!\n');
    } else if (scheduledCount > 0) {
      console.log('📅 Les campagnes approuvées sont programmées et s\'activeront automatiquement à leur date de début.\n');
    } else {
      console.log('⚠️  Note: Assurez-vous qu\'il existe des publicités (ads) pour les campagnes approuvées.\n');
    }

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await pool.end();
  }
}

fixExistingApprovedCampaigns();
