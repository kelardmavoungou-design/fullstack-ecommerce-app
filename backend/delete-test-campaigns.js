const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function deleteTestCampaigns() {
  try {
    console.log('🗑️  Suppression des campagnes et publicités de test...\n');

    // Identifier les campagnes de test par leur titre
    const testTitles = [
      'Promotion Flash - Test Publicité Active',
      'Grande Promotion - Test',
      'Test Campaign',
      'Campagne de test'
    ];

    // Trouver toutes les campagnes de test
    const testCampaigns = await prisma.adCampaign.findMany({
      where: {
        OR: [
          { title: { in: testTitles } },
          { title: { contains: 'Test' } },
          { title: { contains: 'test' } }
        ]
      },
      include: {
        ads: true,
        shop: {
          select: {
            name: true
          }
        }
      }
    });

    console.log(`📊 Campagnes de test trouvées: ${testCampaigns.length}\n`);

    if (testCampaigns.length === 0) {
      console.log('✅ Aucune campagne de test à supprimer.');
      return;
    }

    // Afficher les campagnes qui seront supprimées
    testCampaigns.forEach(campaign => {
      console.log(`❌ Campagne à supprimer:`);
      console.log(`   ID: ${campaign.id}`);
      console.log(`   Titre: "${campaign.title}"`);
      console.log(`   Shop: ${campaign.shop?.name || 'N/A'}`);
      console.log(`   Status: ${campaign.status}`);
      console.log(`   Publicités: ${campaign.ads.length}`);
      console.log('');
    });

    const campaignIds = testCampaigns.map(c => c.id);

    // Supprimer d'abord les impressions des publicités
    console.log('🗑️  Suppression des impressions publicitaires...');
    const deletedImpressions = await prisma.adImpression.deleteMany({
      where: {
        campaign_id: { in: campaignIds }
      }
    });
    console.log(`   ✅ ${deletedImpressions.count} impressions supprimées\n`);

    // Supprimer les clics des publicités
    console.log('🗑️  Suppression des clics publicitaires...');
    const deletedClicks = await prisma.adClick.deleteMany({
      where: {
        campaign_id: { in: campaignIds }
      }
    });
    console.log(`   ✅ ${deletedClicks.count} clics supprimés\n`);

    // Supprimer les publicités
    console.log('🗑️  Suppression des publicités...');
    const deletedAds = await prisma.ad.deleteMany({
      where: {
        campaign_id: { in: campaignIds }
      }
    });
    console.log(`   ✅ ${deletedAds.count} publicités supprimées\n`);

    // Supprimer les campagnes
    console.log('🗑️  Suppression des campagnes...');
    const deletedCampaigns = await prisma.adCampaign.deleteMany({
      where: {
        id: { in: campaignIds }
      }
    });
    console.log(`   ✅ ${deletedCampaigns.count} campagnes supprimées\n`);

    console.log('═'.repeat(80));
    console.log('🎉 Nettoyage terminé avec succès!\n');
    console.log('📊 Résumé:');
    console.log(`   - ${deletedCampaigns.count} campagnes de test supprimées`);
    console.log(`   - ${deletedAds.count} publicités supprimées`);
    console.log(`   - ${deletedImpressions.count} impressions supprimées`);
    console.log(`   - ${deletedClicks.count} clics supprimés`);
    console.log('');
    console.log('✨ Les campagnes approuvées manuellement sont maintenant les seules visibles!');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

deleteTestCampaigns();
