const mysql = require('mysql2/promise');

async function testApprovedAdsDisplay() {
  console.log('🧪 TEST: Publicités approuvées affichées sur la page d\'accueil\n');
  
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
    // 1. Vérifier les campagnes existantes
    console.log('📊 1. Vérification des campagnes existantes...\n');
    
    const [campaigns] = await pool.query(`
      SELECT 
        id, 
        title, 
        status, 
        payment_status,
        start_date,
        end_date,
        approved_at,
        created_at
      FROM ad_campaigns
      ORDER BY created_at DESC
      LIMIT 10
    `);

    console.log(`Total de campagnes trouvées: ${campaigns.length}\n`);
    
    campaigns.forEach(campaign => {
      console.log(`   🎯 Campagne ID ${campaign.id}:`);
      console.log(`      Titre: ${campaign.title}`);
      console.log(`      Statut: ${campaign.status}`);
      console.log(`      Paiement: ${campaign.payment_status}`);
      console.log(`      Début: ${campaign.start_date}`);
      console.log(`      Fin: ${campaign.end_date}`);
      console.log(`      Approuvée le: ${campaign.approved_at || 'Non approuvée'}`);
      console.log('');
    });

    // 2. Vérifier les publicités actives
    console.log('\n📊 2. Vérification des publicités actives...\n');
    
    const now = new Date();
    const [activeAds] = await pool.query(`
      SELECT 
        a.id,
        a.title AS ad_title,
        a.placement,
        a.is_active AS ad_is_active,
        c.id AS campaign_id,
        c.title AS campaign_title,
        c.status AS campaign_status,
        c.start_date,
        c.end_date,
        c.total_budget,
        c.spent_budget
      FROM ads a
      JOIN ad_campaigns c ON a.campaign_id = c.id
      WHERE a.placement = 'home'
        AND a.is_active = 1
        AND c.status = 'active'
        AND c.start_date <= ?
        AND c.end_date >= ?
      ORDER BY c.id DESC
    `, [now, now]);

    console.log(`🎯 Publicités actives pour la page d'accueil: ${activeAds.length}\n`);
    
    activeAds.forEach(ad => {
      console.log(`   ✅ Publicité ID ${ad.id}:`);
      console.log(`      Titre: ${ad.ad_title}`);
      console.log(`      Campagne: ${ad.campaign_title} (ID: ${ad.campaign_id})`);
      console.log(`      Statut campagne: ${ad.campaign_status}`);
      console.log(`      Budget: ${ad.spent_budget}/${ad.total_budget} F CFA`);
      console.log('');
    });

    // 3. Vérifier les campagnes approuvées qui ne sont pas actives
    console.log('\n📊 3. Campagnes approuvées non actives...\n');
    
    const [approvedNotActive] = await pool.query(`
      SELECT 
        id,
        title,
        status,
        approved_at,
        start_date,
        end_date,
        payment_status
      FROM ad_campaigns
      WHERE approved_at IS NOT NULL
        AND status != 'active'
        AND status != 'expired'
        AND status != 'rejected'
        AND status != 'cancelled'
      ORDER BY approved_at DESC
    `);

    console.log(`🔍 Campagnes approuvées mais non actives: ${approvedNotActive.length}\n`);
    
    approvedNotActive.forEach(campaign => {
      const startDate = new Date(campaign.start_date);
      const shouldBeActive = startDate <= now;
      
      console.log(`   ${shouldBeActive ? '⚠️' : '📅'} Campagne ID ${campaign.id}:`);
      console.log(`      Titre: ${campaign.title}`);
      console.log(`      Statut actuel: ${campaign.status}`);
      console.log(`      Date de début: ${campaign.start_date}`);
      console.log(`      ${shouldBeActive ? '❌ DEVRAIT ÊTRE ACTIVE!' : '✅ Date future, normal'}`);
      console.log('');
    });

    // 4. Proposer des corrections
    console.log('\n🔧 4. Corrections à appliquer...\n');
    
    let fixCount = 0;
    for (const campaign of approvedNotActive) {
      const startDate = new Date(campaign.start_date);
      const endDate = new Date(campaign.end_date);
      
      if (startDate <= now && endDate >= now && campaign.status === 'pending') {
        console.log(`   🔧 Activation de la campagne "${campaign.title}"...`);
        
        await pool.query(`
          UPDATE ad_campaigns
          SET status = 'active',
              last_status_change = NOW()
          WHERE id = ?
        `, [campaign.id]);
        
        fixCount++;
        console.log(`      ✅ Campagne activée!\n`);
      } else if (startDate <= now && endDate >= now && campaign.status === 'approved') {
        console.log(`   🔧 Activation de la campagne "${campaign.title}"...`);
        
        await pool.query(`
          UPDATE ad_campaigns
          SET status = 'active',
              last_status_change = NOW()
          WHERE id = ?
        `, [campaign.id]);
        
        fixCount++;
        console.log(`      ✅ Campagne activée!\n`);
      }
    }

    if (fixCount > 0) {
      console.log(`\n✅ ${fixCount} campagne(s) activée(s)!\n`);
    } else {
      console.log('\n✅ Aucune correction nécessaire.\n');
    }

    // 5. Résumé final
    console.log('\n📊 RÉSUMÉ FINAL\n');
    console.log('════════════════════════════════════════════════════\n');
    
    const [summary] = await pool.query(`
      SELECT 
        status,
        COUNT(*) as count
      FROM ad_campaigns
      GROUP BY status
    `);
    
    console.log('Distribution des campagnes par statut:');
    summary.forEach(s => {
      console.log(`   ${s.status}: ${s.count}`);
    });
    
    const [activeSummary] = await pool.query(`
      SELECT COUNT(*) as count
      FROM ads a
      JOIN ad_campaigns c ON a.campaign_id = c.id
      WHERE a.placement = 'home'
        AND a.is_active = 1
        AND c.status = 'active'
        AND c.start_date <= NOW()
        AND c.end_date >= NOW()
    `);
    
    console.log(`\n✅ Publicités affichables sur la page d'accueil: ${activeSummary[0].count}\n`);
    
    if (activeSummary[0].count > 0) {
      console.log('🎉 SUCCESS! Les publicités approuvées sont maintenant visibles!\n');
    } else {
      console.log('⚠️  Aucune publicité à afficher. Vérifiez:\n');
      console.log('   1. Qu\'une campagne a été créée et approuvée');
      console.log('   2. Que des publicités ont été ajoutées à la campagne');
      console.log('   3. Que les dates de la campagne incluent aujourd\'hui');
      console.log('   4. Que le placement est "home"\n');
    }

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await pool.end();
  }
}

testApprovedAdsDisplay();
