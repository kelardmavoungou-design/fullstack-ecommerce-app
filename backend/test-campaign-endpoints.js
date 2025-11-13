const mysql = require('mysql2/promise');

async function testCampaignEndpoints() {
  console.log('🧪 TEST: Endpoints des campagnes publicitaires\n');
  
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
    // 1. Tester les campagnes vendeur
    console.log('📊 1. Test des campagnes pour le vendeur...\n');
    
    const [sellerCampaigns] = await pool.query(`
      SELECT 
        c.id,
        c.title,
        c.status,
        c.payment_status,
        c.total_budget,
        c.spent_budget,
        c.start_date,
        c.end_date,
        c.created_at,
        s.id as shop_id,
        s.name as shop_name,
        s.seller_id
      FROM ad_campaigns c
      JOIN shops s ON c.shop_id = s.id
      ORDER BY c.created_at DESC
      LIMIT 5
    `);

    console.log(`✅ Campagnes dans la base de données: ${sellerCampaigns.length}\n`);
    
    sellerCampaigns.forEach(campaign => {
      console.log(`   🎯 Campagne ID ${campaign.id}:`);
      console.log(`      Titre: ${campaign.title}`);
      console.log(`      Boutique: ${campaign.shop_name} (seller_id: ${campaign.seller_id})`);
      console.log(`      Statut: ${campaign.status}`);
      console.log(`      Paiement: ${campaign.payment_status}`);
      console.log('');
    });

    // 2. Vérifier les relations Prisma
    console.log('📊 2. Vérification des relations...\n');
    
    const [relationCheck] = await pool.query(`
      SELECT 
        c.id as campaign_id,
        c.title,
        s.id as shop_id,
        s.name as shop_name,
        u.id as seller_id,
        u.full_name as seller_name,
        u.email as seller_email
      FROM ad_campaigns c
      JOIN shops s ON c.shop_id = s.id
      JOIN users u ON s.seller_id = u.id
      LIMIT 3
    `);

    console.log(`✅ Relations vérifiées: ${relationCheck.length} campagnes\n`);
    
    relationCheck.forEach(row => {
      console.log(`   ✅ Campagne "${row.title}":`);
      console.log(`      → Boutique: ${row.shop_name} (ID: ${row.shop_id})`);
      console.log(`      → Vendeur: ${row.seller_name} (ID: ${row.seller_id})`);
      console.log(`      → Email: ${row.seller_email}`);
      console.log('');
    });

    // 3. Tester les campagnes en attente (pour admin)
    console.log('📊 3. Test des campagnes en attente (Admin)...\n');
    
    const [pendingCampaigns] = await pool.query(`
      SELECT 
        c.id,
        c.title,
        c.status,
        c.payment_status,
        c.submitted_at,
        s.name as shop_name,
        u.full_name as seller_name,
        u.email as seller_email
      FROM ad_campaigns c
      JOIN shops s ON c.shop_id = s.id
      JOIN users u ON s.seller_id = u.id
      WHERE c.status = 'pending'
      ORDER BY c.submitted_at ASC
    `);

    console.log(`✅ Campagnes en attente: ${pendingCampaigns.length}\n`);
    
    if (pendingCampaigns.length > 0) {
      pendingCampaigns.forEach(campaign => {
        console.log(`   ⏳ Campagne "${campaign.title}":`);
        console.log(`      Boutique: ${campaign.shop_name}`);
        console.log(`      Vendeur: ${campaign.seller_name} (${campaign.seller_email})`);
        console.log(`      Soumise le: ${campaign.submitted_at || 'Non soumise'}`);
        console.log('');
      });
    } else {
      console.log('   ℹ️  Aucune campagne en attente d\'approbation\n');
    }

    // 4. Tester les publicités
    console.log('📊 4. Test des publicités créées...\n');
    
    const [ads] = await pool.query(`
      SELECT 
        a.id,
        a.title,
        a.placement,
        a.is_active,
        a.status,
        c.id as campaign_id,
        c.title as campaign_title,
        c.status as campaign_status
      FROM ads a
      JOIN ad_campaigns c ON a.campaign_id = c.id
      LIMIT 5
    `);

    console.log(`✅ Publicités trouvées: ${ads.length}\n`);
    
    ads.forEach(ad => {
      console.log(`   📢 Publicité "${ad.title}":`);
      console.log(`      Campagne: ${ad.campaign_title} (${ad.campaign_status})`);
      console.log(`      Placement: ${ad.placement}`);
      console.log(`      Active: ${ad.is_active ? 'Oui' : 'Non'}`);
      console.log(`      Statut: ${ad.status}`);
      console.log('');
    });

    // 5. Simuler l'appel de l'endpoint GET /api/ad-campaigns
    console.log('📊 5. Simulation de l\'endpoint vendeur GET /api/ad-campaigns...\n');
    
    // Trouver un vendeur avec des campagnes
    const [sellerWithCampaigns] = await pool.query(`
      SELECT DISTINCT s.seller_id
      FROM ad_campaigns c
      JOIN shops s ON c.shop_id = s.id
      LIMIT 1
    `);

    if (sellerWithCampaigns.length > 0) {
      const sellerId = sellerWithCampaigns[0].seller_id;
      
      const [sellerCampaignList] = await pool.query(`
        SELECT 
          c.*,
          s.name as shop_name
        FROM ad_campaigns c
        JOIN shops s ON c.shop_id = s.id
        WHERE s.seller_id = ?
        ORDER BY c.created_at DESC
      `, [sellerId]);

      console.log(`✅ Campagnes pour le vendeur ID ${sellerId}: ${sellerCampaignList.length}\n`);
      
      sellerCampaignList.forEach(campaign => {
        console.log(`   📋 ${campaign.title}`);
        console.log(`      Boutique: ${campaign.shop_name}`);
        console.log(`      Statut: ${campaign.status} / ${campaign.payment_status}`);
        console.log('');
      });
    } else {
      console.log('   ⚠️  Aucun vendeur avec des campagnes trouvé\n');
    }

    // 6. Simuler l'appel de l'endpoint GET /api/ad-campaigns/pending
    console.log('📊 6. Simulation de l\'endpoint admin GET /api/ad-campaigns/pending...\n');
    
    const [adminPendingList] = await pool.query(`
      SELECT 
        c.*,
        s.name as shop_name,
        u.full_name as seller_name,
        u.email as seller_email
      FROM ad_campaigns c
      JOIN shops s ON c.shop_id = s.id
      JOIN users u ON s.seller_id = u.id
      WHERE c.status = 'pending'
      ORDER BY c.submitted_at ASC
    `);

    console.log(`✅ Résultat pour admin (campagnes pending): ${adminPendingList.length}\n`);

    if (adminPendingList.length > 0) {
      adminPendingList.forEach(campaign => {
        const data = {
          id: campaign.id,
          title: campaign.title,
          status: campaign.status,
          shop: {
            name: campaign.shop_name,
            seller: {
              full_name: campaign.seller_name,
              email: campaign.seller_email
            }
          }
        };
        console.log('   📦 Réponse API simulée:', JSON.stringify(data, null, 2));
        console.log('');
      });
    }

    // 7. Résumé final
    console.log('\n═══════════════════════════════════════════════════════════════\n');
    console.log('📊 RÉSUMÉ FINAL\n');
    console.log(`✅ Total campagnes: ${sellerCampaigns.length}`);
    console.log(`✅ Campagnes en attente: ${pendingCampaigns.length}`);
    console.log(`✅ Publicités créées: ${ads.length}`);
    console.log('');
    
    if (sellerCampaigns.length === 0) {
      console.log('⚠️  PROBLÈME: Aucune campagne dans la base de données');
      console.log('   Solution: Créez une campagne de test');
      console.log('   Commande: node create-test-active-campaign.js\n');
    } else if (ads.length === 0) {
      console.log('⚠️  PROBLÈME: Des campagnes existent mais aucune publicité créée');
      console.log('   Solution: Les campagnes doivent avoir des publicités (ads)');
      console.log('   Les publicités sont créées automatiquement lors du paiement\n');
    } else {
      console.log('✅ La base de données contient des campagnes et des publicités');
      console.log('');
      console.log('📝 Si l\'interface affiche une erreur:');
      console.log('   1. Vérifier que le backend est démarré (npm run dev)');
      console.log('   2. Vérifier la console du backend pour les erreurs');
      console.log('   3. Vérifier la console du navigateur (F12)');
      console.log('   4. Vérifier que le token JWT est valide');
      console.log('   5. Redémarrer le backend après les modifications du code\n');
    }

    console.log('═══════════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await pool.end();
  }
}

testCampaignEndpoints();
