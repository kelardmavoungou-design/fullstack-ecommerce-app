const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkActiveAds() {
  console.log('===== ACTIVE HOME ADS =====\n');
  
  const ads = await prisma.ad.findMany({
    where: {
      placement: 'home',
      is_active: true
    },
    include: {
      campaign: true
    }
  });

  ads.forEach(a => {
    console.log(`Ad #${a.id}: "${a.title}"`);
    console.log(`  Campaign: #${a.campaign_id} "${a.campaign.title}" (status: ${a.campaign.status})`);
    console.log('');
  });

  await prisma.$disconnect();
}

checkActiveAds().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});