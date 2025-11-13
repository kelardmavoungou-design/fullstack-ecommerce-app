const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCampaigns() {
  console.log('===== APPROVED/ACTIVE CAMPAIGNS =====\n');
  
  const campaigns = await prisma.adCampaign.findMany({
    where: {
      OR: [
        { status: 'approved' },
        { status: 'active' }
      ]
    },
    include: {
      ads: {
        where: {
          placement: 'home'
        }
      }
    }
  });

  campaigns.forEach(c => {
    const activeAds = c.ads.filter(a => a.is_active);
    console.log(`Campaign #${c.id}: "${c.title}"`);
    console.log(`  Status: ${c.status}`);
    console.log(`  Active Ads: ${activeAds.length}/${c.ads.length}`);
    console.log(`  Dates: ${c.start_date?.toISOString().split('T')[0]} to ${c.end_date?.toISOString().split('T')[0]}`);
    console.log(`  Budget: ${c.total_budget} F CFA (spent: ${c.spent_budget})`);
    console.log('');
  });

  await prisma.$disconnect();
}

checkCampaigns().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});