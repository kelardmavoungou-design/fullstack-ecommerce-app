const mysql = require('mysql2/promise');

async function createTestActiveCampaign() {
  console.log('🧪 Création d\'une campagne de test ACTIVE pour aujourd\'hui\n');
  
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
    // 1. Trouver une boutique de vendeur
    console.log('📊 1. Recherche d\'une boutique...\n');
    
    const [shops] = await pool.query(`
      SELECT s.id, s.name, s.seller_id, u.full_name
      FROM shops s
      JOIN users u ON s.seller_id = u.id
      WHERE s.is_active = 1
      LIMIT 1
    `);

    if (shops.length === 0) {
      console.log('❌ Aucune boutique trouvée. Veuillez créer une boutique d\'abord.\n');
      return;
    }

    const shop = shops[0];
    console.log(`✅ Boutique trouvée: ${shop.name} (ID: ${shop.id}) - Vendeur: ${shop.full_name}\n`);

    // 2. Créer une campagne active pour aujourd'hui
    console.log('📊 2. Création de la campagne publicitaire...\n');
    
    const now = new Date();
    const startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0); // Début aujourd'hui à minuit
    
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 30); // 30 jours de durée
    
    const totalBudget = 5000; // 5000 F CFA de budget

    const [campaignResult] = await pool.query(`
      INSERT INTO ad_campaigns (
        shop_id,
        title,
        description,
        image,
        target_url,
        budget_type,
        total_budget,
        spent_budget,
        start_date,
        end_date,
        status,
        payment_status,
        paid_amount,
        approved_at,
        last_status_change
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
    `, [
      shop.id,
      'Promotion Flash - Test Publicité Active',
      'Découvrez nos offres exceptionnelles sur tous nos produits ! Livraison gratuite.',
      'https://via.placeholder.com/1200x600/FF8C00/FFFFFF?text=Promotion+Flash',
      'http://localhost:5173',
      'total',
      totalBudget,
      0, // Aucune dépense pour le moment
      startDate,
      endDate,
      'active', // STATUT ACTIVE
      'paid',
      totalBudget
    ]);

    const campaignId = campaignResult.insertId;
    console.log(`✅ Campagne créée avec ID: ${campaignId}`);
    console.log(`   Titre: Promotion Flash - Test Publicité Active`);
    console.log(`   Statut: active`);
    console.log(`   Budget: ${totalBudget} F CFA`);
    console.log(`   Début: ${startDate.toLocaleDateString()}`);
    console.log(`   Fin: ${endDate.toLocaleDateString()}\n`);

    // 3. Créer des publicités pour la campagne
    console.log('📊 3. Création des publicités...\n');
    
    const ads = [
      {
        title: '🔥 Promotion Flash - 50% de réduction !',
        content: 'Ne manquez pas cette opportunité exceptionnelle ! Réduction de 50% sur tous nos produits pendant 24h seulement.',
        image: 'https://via.placeholder.com/1200x600/FF6347/FFFFFF?text=50%25+DE+REDUCTION',
        placement: 'home'
      },
      {
        title: '🎁 Livraison Gratuite - Offre Spéciale',
        content: 'Profitez de la livraison gratuite sur toutes vos commandes ce mois-ci !',
        image: 'https://via.placeholder.com/1200x600/4169E1/FFFFFF?text=LIVRAISON+GRATUITE',
        placement: 'home'
      },
      {
        title: '⭐ Nouveaux Arrivages - Découvrez-les maintenant',
        content: 'De nouveaux produits viennent d\'arriver ! Soyez les premiers à les découvrir.',
        image: 'https://via.placeholder.com/1200x600/32CD32/FFFFFF?text=NOUVEAUTES',
        placement: 'home'
      }
    ];

    for (const ad of ads) {
      await pool.query(`
        INSERT INTO ads (
          campaign_id,
          title,
          content,
          image,
          target_url,
          placement,
          target_age_min,
          target_age_max,
          cost_model,
          cost_per_click,
          is_active,
          status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        campaignId,
        ad.title,
        ad.content,
        ad.image,
        'http://localhost:5173',
        ad.placement,
        18, // Age minimum
        65, // Age maximum
        'cpc', // Coût par clic
        50, // 50 F CFA par clic
        1, // is_active = true
        'active'
      ]);

      console.log(`   ✅ Publicité créée: ${ad.title}`);
    }

    console.log('');

    // 4. Vérification finale
    console.log('📊 4. Vérification finale...\n');
    
    const [verification] = await pool.query(`
      SELECT 
        a.id,
        a.title,
        a.placement,
        a.is_active,
        c.status as campaign_status,
        c.start_date,
        c.end_date
      FROM ads a
      JOIN ad_campaigns c ON a.campaign_id = c.id
      WHERE c.id = ?
        AND a.placement = 'home'
        AND a.is_active = 1
        AND c.status = 'active'
        AND c.start_date <= NOW()
        AND c.end_date >= NOW()
    `, [campaignId]);

    console.log(`🎯 Publicités actives créées: ${verification.length}\n`);
    
    verification.forEach(ad => {
      console.log(`   ✅ ${ad.title}`);
      console.log(`      Statut campagne: ${ad.campaign_status}`);
      console.log(`      Placement: ${ad.placement}`);
      console.log('');
    });

    // 5. Test de l'endpoint serveAds
    console.log('📊 5. Test de l\'endpoint /api/ad-campaigns/serve/multiple...\n');
    
    const [serveTest] = await pool.query(`
      SELECT 
        a.id,
        a.campaign_id,
        a.title,
        a.content,
        a.image,
        a.target_url,
        a.placement
      FROM ads a
      JOIN ad_campaigns c ON a.campaign_id = c.id
      WHERE a.placement = 'home'
        AND a.is_active = 1
        AND c.status = 'active'
        AND c.start_date <= NOW()
        AND c.end_date >= NOW()
        AND (c.spent_budget < c.total_budget)
      ORDER BY RAND()
      LIMIT 3
    `);

    console.log(`🎯 Publicités qui seront servies (simulation): ${serveTest.length}\n`);
    
    serveTest.forEach((ad, index) => {
      console.log(`   ${index + 1}. ${ad.title}`);
    });

    console.log('');
    console.log('═══════════════════════════════════════════════════════════════\n');
    console.log('🎉 SUCCESS! Campagne de test créée avec succès!\n');
    console.log('📌 Prochaines étapes:\n');
    console.log('   1. Démarrez le serveur backend (npm run dev)');
    console.log('   2. Démarrez le frontend (npm run dev)');
    console.log('   3. Ouvrez la page d\'accueil: http://localhost:5173');
    console.log('   4. Les publicités devraient s\'afficher automatiquement!\n');
    console.log('═══════════════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await pool.end();
  }
}

createTestActiveCampaign();
