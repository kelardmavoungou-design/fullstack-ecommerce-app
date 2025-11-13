const mysql = require('mysql2/promise');

async function fixCampaignStatus() {
  console.log('🔧 FIX: Correction du statut des campagnes\n');
  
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
    // 1. Trouver les campagnes avec statut NULL ou vide
    console.log('📊 1. Recherche des campagnes avec statut invalide...\n');
    
    const [invalidCampaigns] = await pool.query(`
      SELECT 
        id,
        title,
        status,
        payment_status,
        approved_at,
        start_date,
        end_date
      FROM ad_campaigns
      WHERE status IS NULL OR status = ''
    `);

    console.log(`Trouvé: ${invalidCampaigns.length} campagne(s) avec statut invalide\n`);

    if (invalidCampaigns.length === 0) {
      console.log('✅ Toutes les campagnes ont un statut valide!\n');
      
      // Afficher toutes les campagnes pour vérification
      const [allCampaigns] = await pool.query(`
        SELECT id, title, status, payment_status
        FROM ad_campaigns
        ORDER BY id
      `);
      
      console.log('📋 État actuel de toutes les campagnes:\n');
      allCampaigns.forEach(c => {
        console.log(`   ID ${c.id}: ${c.title}`);
        console.log(`      Statut: ${c.status || '(vide)'}`);
        console.log(`      Paiement: ${c.payment_status}`);
        console.log('');
      });
      
      return;
    }

    // 2. Corriger chaque campagne
    console.log('🔧 2. Application des corrections...\n');
    
    const now = new Date();
    let fixedCount = 0;

    for (const campaign of invalidCampaigns) {
      const startDate = new Date(campaign.start_date);
      const endDate = new Date(campaign.end_date);
      
      let newStatus;
      let statusLabel;
      
      // Déterminer le bon statut
      if (campaign.payment_status !== 'paid') {
        newStatus = 'draft';
        statusLabel = '📝 DRAFT (non payée)';
      } else if (campaign.approved_at) {
        // Campagne payée et approuvée
        if (startDate <= now && endDate >= now) {
          newStatus = 'active';
          statusLabel = '🟢 ACTIVE';
        } else if (startDate > now) {
          newStatus = 'approved';
          statusLabel = '🟡 APPROVED (programmée)';
        } else {
          newStatus = 'expired';
          statusLabel = '⚫ EXPIRED';
        }
      } else {
        // Campagne payée mais pas encore approuvée
        newStatus = 'pending';
        statusLabel = '🟠 PENDING (en attente d\'approbation)';
      }

      console.log(`   🎯 Campagne "${campaign.title}":`);
      console.log(`      Statut actuel: ${campaign.status || '(vide)'}`);
      console.log(`      Nouveau statut: ${newStatus} ${statusLabel}`);
      console.log(`      Paiement: ${campaign.payment_status}`);
      console.log(`      Approuvée: ${campaign.approved_at ? 'Oui' : 'Non'}`);
      console.log(`      Période: ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`);

      // Mettre à jour le statut
      await pool.query(`
        UPDATE ad_campaigns
        SET status = ?,
            last_status_change = NOW()
        WHERE id = ?
      `, [newStatus, campaign.id]);

      // Si la campagne devient active, activer aussi les publicités
      if (newStatus === 'active') {
        await pool.query(`
          UPDATE ads
          SET status = 'active',
              is_active = 1
          WHERE campaign_id = ?
            AND status != 'rejected'
        `, [campaign.id]);
        
        console.log(`      ✅ Publicités activées également`);
      }

      fixedCount++;
      console.log(`      ✅ Corrigé!\n`);
    }

    // 3. Résumé
    console.log('\n📊 RÉSUMÉ DE LA CORRECTION\n');
    console.log('════════════════════════════════════════════════════\n');
    console.log(`✅ ${fixedCount} campagne(s) corrigée(s)\n`);

    // 4. Afficher l'état final
    const [finalState] = await pool.query(`
      SELECT 
        id,
        title,
        status,
        payment_status,
        start_date,
        end_date
      FROM ad_campaigns
      ORDER BY id
    `);

    console.log('📋 État final de toutes les campagnes:\n');
    finalState.forEach(c => {
      console.log(`   🎯 ID ${c.id}: ${c.title}`);
      console.log(`      Statut: ${c.status}`);
      console.log(`      Paiement: ${c.payment_status}`);
      console.log(`      Période: ${new Date(c.start_date).toLocaleDateString()} - ${new Date(c.end_date).toLocaleDateString()}`);
      console.log('');
    });

    console.log('═══════════════════════════════════════════════════════════════\n');
    console.log('🎉 SUCCESS! Les campagnes ont été corrigées!\n');
    console.log('📌 Prochaines étapes:\n');
    console.log('   1. Redémarrez le serveur backend (npm run dev)');
    console.log('   2. Rechargez l\'interface vendeur');
    console.log('   3. Rechargez le dashboard administrateur');
    console.log('   4. Les campagnes devraient maintenant s\'afficher correctement!\n');
    console.log('═══════════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await pool.end();
  }
}

fixCampaignStatus();
