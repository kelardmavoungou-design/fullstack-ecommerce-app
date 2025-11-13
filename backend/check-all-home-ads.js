const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAllHomeAds() {
  console.log('===== ALL HOME ADS =====\n');
  
  const ads = await prisma.ad.findMany({
    where: {
      placement: 'home'
    },
    include: {
      campaign: true
    }
  });

  ads.forEach(a => {
    console.log(`Ad #${a.id}: "${a.title}"`);
    console.log(`  Status: ${a.is_active ? 'ACTIVE' : 'INACTIVE'}`);
    console.log(`  Campaign: #${a.campaign_id} "${a.campaign.title}" (status: ${a.campaign.status})`);
    console.log('');
  });

  await prisma.$disconnect();
}

checkAllHomeAds().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});