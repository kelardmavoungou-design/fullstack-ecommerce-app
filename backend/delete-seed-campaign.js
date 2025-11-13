const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function deleteSeedCampaign() {
  try {
    console.log('🗑️  Suppression de la campagne de seed (ID #1)...\n');

    // Vérifier si la campagne existe
    const campaign = await prisma.adCampaign.findUnique({
      where: { id: 1 },
      include: {
        ads: true,
        shop: {
          select: {
            name: true
          }
        }
      }
    });

    if (!campaign) {
      console.log('✅ La campagne de seed (ID #1) n\'existe pas ou a déjà été supprimée.');
      return;
    }

    console.log('📊 Campagne de seed trouvée:');
    console.log(`   ID: ${campaign.id}`);
    console.log(`   Titre: "${campaign.title}"`);
    console.log(`   Shop: ${campaign.shop?.name || 'N/A'}`);
    console.log(`   Status: ${campaign.status}`);
    console.log(`   Publicités: ${campaign.ads.length}`);
    console.log('');

    if (campaign.ads.length > 0) {
      console.log('   Publicités à supprimer:');
      campaign.ads.forEach(ad => {
        console.log(`   - Ad #${ad.id}: "${ad.title}"`);
      });
      console.log('');
    }

    // Supprimer les impressions
    console.log('🗑️  Suppression des impressions...');
    const deletedImpressions = await prisma.adImpression.deleteMany({
      where: { campaign_id: 1 }
    });
    console.log(`   ✅ ${deletedImpressions.count} impressions supprimées\n`);

    // Supprimer les clics
    console.log('🗑️  Suppression des clics...');
    const deletedClicks = await prisma.adClick.deleteMany({
      where: { campaign_id: 1 }
    });
    console.log(`   ✅ ${deletedClicks.count} clics supprimés\n`);

    // Supprimer les publicités
    console.log('🗑️  Suppression des publicités...');
    const deletedAds = await prisma.ad.deleteMany({
      where: { campaign_id: 1 }
    });
    console.log(`   ✅ ${deletedAds.count} publicités supprimées\n`);

    // Supprimer la campagne
    console.log('🗑️  Suppression de la campagne...');
    await prisma.adCampaign.delete({
      where: { id: 1 }
    });
    console.log(`   ✅ Campagne #1 supprimée\n`);

    console.log('═'.repeat(80));
    console.log('🎉 Campagne de seed supprimée avec succès!\n');
    console.log('📊 Résumé:');
    console.log(`   - 1 campagne de seed supprimée`);
    console.log(`   - ${deletedAds.count} publicités supprimées`);
    console.log(`   - ${deletedImpressions.count} impressions supprimées`);
    console.log(`   - ${deletedClicks.count} clics supprimés`);
    console.log('');
    console.log('✨ Seules les vraies campagnes approuvées manuellement restent!');
    console.log('');
    console.log('⚠️  IMPORTANT: Commentez le code de création de campagne dans seed.js');
    console.log('   pour éviter qu\'elle ne soit recréée au prochain seed.');

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

deleteSeedCampaign();
