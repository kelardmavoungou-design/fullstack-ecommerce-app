const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCampaign5Ads() {
  try {
    const ads = await prisma.ad.findMany({
      where: { campaign_id: 5 },
      select: {
        id: true,
        title: true,
        placement: true,
        is_active: true,
        status: true
      },
      orderBy: { id: 'asc' }
    });

    console.log(`\n📊 Publicités de la Campagne #5:\n`);
    ads.forEach(ad => {
      console.log(`Ad #${ad.id}: ${ad.title}`);
      console.log(`  Placement: ${ad.placement}`);
      console.log(`  Status: ${ad.status}`);
      console.log(`  Active: ${ad.is_active}`);
      console.log('');
    });

    // Compter par placement
    const homePlacement = ads.filter(ad => ad.placement === 'home');
    const sidebarPlacement = ads.filter(ad => ad.placement === 'sidebar');
    
    console.log(`📍 Par placement:`);
    console.log(`  home: ${homePlacement.length} ads`);
    console.log(`  sidebar: ${sidebarPlacement.length} ads`);
    console.log('');

    // Compter les actives
    const activeAds = ads.filter(ad => ad.is_active && ad.status === 'active');
    console.log(`✅ Publicités actives: ${activeAds.length}/${ads.length}`);
    
    if (homePlacement.length < 2) {
      console.log('\n⚠️  PROBLÈME: Moins de 2 publicités avec placement="home"');
      console.log('   Le slider a besoin d\'au moins 2 publicités pour naviguer.');
    }

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkCampaign5Ads();
