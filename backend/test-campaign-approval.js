const mysql = require('mysql2/promise');

async function testCampaignApproval() {
  console.log('🧪 TEST: Approbation de campagnes et activation des publicités\n');
  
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
    // 1. Vérifier l'état actuel des campagnes
    console.log('📊 1. État actuel des campagnes...\n');
    
    const [campaigns] = await pool.query(`
      SELECT 
        c.id,
        c.title,
        c.status,
        c.payment_status,
        c.approved_at,
        c.start_date,
        c.end_date,
        COUNT(a.id) as ad_count,
        SUM(CASE WHEN a.is_active = 1 THEN 1 ELSE 0 END) as active_ads
      FROM ad_campaigns c
      LEFT JOIN ads a ON c.id = a.campaign_id
      GROUP BY c.id
      ORDER BY c.id
    `);

    console.log(`Total de campagnes: ${campaigns.length}\n`);
    
    campaigns.forEach(campaign => {
      const now = new Date();
      const startDate = new Date(campaign.start_date);
      const shouldBeActive = startDate <= now && campaign.approved_at;
      
      console.log(`   🎯 Campagne ID ${campaign.id}: ${campaign.title}`);
      console.log(`      Statut: ${campaign.status}`);
      console.log(`      Paiement: ${campaign.payment_status}`);
      console.log(`      Approuvée: ${campaign.approved_at ? 'Oui' : 'Non'}`);
      console.log(`      Date début: ${campaign.start_date}`);
      console.log(`      Publicités: ${campaign.ad_count} (${campaign.active_ads} actives)`);
      console.log(`      ${shouldBeActive ? '✅ Devrait être active' : '📅 Future ou non approuvée'}`);
      console.log('');
    });

    // 2. Vérifier les publicités
    console.log('📊 2. État des publicités...\n');
    
    const [ads] = await pool.query(`
      SELECT 
        a.id,
        a.title,
        a.status as ad_status,
        a.is_active,
        a.placement,
        c.id as campaign_id,
        c.title as campaign_title,
        c.status as campaign_status
      FROM ads a
      JOIN ad_campaigns c ON a.campaign_id = c.id
      ORDER BY c.id, a.id
    `);

    console.log(`Total de publicités: ${ads.length}\n`);
    
    const groupedByCampaign = ads.reduce((acc, ad) => {
      if (!acc[ad.campaign_id]) {
        acc[ad.campaign_id] = [];
      }
      acc[ad.campaign_id].push(ad);
      return acc;
    }, {});

    Object.keys(groupedByCampaign).forEach(campaignId => {
      const campaignAds = groupedByCampaign[campaignId];
      const campaign = campaigns.find(c => c.id === parseInt(campaignId));
      
      console.log(`   📢 Campagne "${campaign.title}" (${campaign.status}):`);
      campaignAds.forEach(ad => {
        const statusMatch = ad.ad_status === campaign.status;
        const activeMatch = (campaign.status === 'active') === (ad.is_active === 1);
        
        console.log(`      ${statusMatch && activeMatch ? '✅' : '⚠️'} ${ad.title}`);
        console.log(`         Statut pub: ${ad.ad_status} | Active: ${ad.is_active ? 'Oui' : 'Non'}`);
        console.log(`         Placement: ${ad.placement}`);
        
        if (!statusMatch || !activeMatch) {
          console.log(`         ⚠️ PROBLÈME: Devrait être ${campaign.status === 'active' ? 'active' : campaign.status}`);
        }
      });
      console.log('');
    });

    // 3. Vérifier les campagnes affichables
    console.log('📊 3. Publicités affichables sur la page d\'accueil...\n');
    
    const now = new Date();
    const [displayableAds] = await pool.query(`
      SELECT 
        a.id,
        a.title,
        c.title as campaign_title,
        c.status as campaign_status
      FROM ads a
      JOIN ad_campaigns c ON a.campaign_id = c.id
      WHERE a.placement = 'home'
        AND a.is_active = 1
        AND c.status = 'active'
        AND c.start_date <= ?
        AND c.end_date >= ?
        AND c.spent_budget < c.total_budget
    `, [now, now]);

    console.log(`✅ Publicités affichables: ${displayableAds.length}\n`);
    
    if (displayableAds.length > 0) {
      displayableAds.forEach((ad, index) => {
        console.log(`   ${index + 1}. ${ad.title}`);
        console.log(`      Campagne: ${ad.campaign_title}`);
      });
      console.log('\n🎉 Les publicités sont prêtes pour la page d\'accueil!\n');
    } else {
      console.log('   ⚠️ Aucune publicité affichable\n');
      console.log('   Raisons possibles:');
      console.log('   - Campagne pas encore approuvée (status != active)');
      console.log('   - Publicités pas activées (is_active = 0)');
      console.log('   - Date de début future');
      console.log('   - Budget épuisé\n');
    }

    // 4. Recommandations
    console.log('═══════════════════════════════════════════════════════════════\n');
    console.log('📋 RÉSUMÉ ET RECOMMANDATIONS\n');
    
    const pendingCampaigns = campaigns.filter(c => c.status === 'pending' && c.payment_status === 'paid');
    const approvedNotActive = campaigns.filter(c => c.status === 'approved');
    const activeCampaigns = campaigns.filter(c => c.status === 'active');
    
    console.log(`✅ Campagnes actives: ${activeCampaigns.length}`);
    console.log(`🟡 Campagnes approuvées (futures): ${approvedNotActive.length}`);
    console.log(`🟠 Campagnes en attente d'approbation: ${pendingCampaigns.length}\n`);

    if (pendingCampaigns.length > 0) {
      console.log('📌 Actions nécessaires:');
      console.log(`   1. Approuver ${pendingCampaigns.length} campagne(s) dans le dashboard admin`);
      console.log('   2. Les publicités seront automatiquement activées\n');
    }

    if (displayableAds.length === 0 && activeCampaigns.length > 0) {
      console.log('⚠️ ATTENTION:');
      console.log('   Des campagnes sont actives mais aucune pub affichable!');
      console.log('   Vérifiez que is_active = 1 pour les publicités\n');
    }

    console.log('═══════════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await pool.end();
  }
}

testCampaignApproval();
