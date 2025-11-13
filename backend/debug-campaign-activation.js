const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugCampaignActivation() {
  const now = new Date();
  console.log('Current time:', now.toISOString());
  console.log('Current date (YYYY-MM-DD):', now.toISOString().split('T')[0]);
  console.log('');

  // Find all approved campaigns
  const approvedCampaigns = await prisma.adCampaign.findMany({
    where: {
      status: 'approved'
    },
    include: {
      ads: {
        where: {
          placement: 'home'
        }
      }
    }
  });

  console.log('===== APPROVED CAMPAIGNS =====');
  approvedCampaigns.forEach(c => {
    const startDate = new Date(c.start_date);
    const endDate = new Date(c.end_date);
    const shouldStart = startDate <= now;
    const shouldEnd = endDate >= now;
    
    console.log(`Campaign #${c.id}: "${c.title}"`);
    console.log(`  Status: ${c.status}`);
    console.log(`  Dates: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);
    console.log(`  Should start: ${shouldStart ? 'YES' : 'NO'}`);
    console.log(`  Should end: ${shouldEnd ? 'YES' : 'NO'}`);
    console.log(`  Active ads: ${c.ads.filter(a => a.is_active).length}/${c.ads.length}`);
    console.log('');
  });

  // Find all active campaigns
  const activeCampaigns = await prisma.adCampaign.findMany({
    where: {
      status: 'active'
    },
    include: {
      ads: {
        where: {
          placement: 'home'
        }
      }
    }
  });

  console.log('===== ACTIVE CAMPAIGNS =====');
  activeCampaigns.forEach(c => {
    const startDate = new Date(c.start_date);
    const endDate = new Date(c.end_date);
    
    console.log(`Campaign #${c.id}: "${c.title}"`);
    console.log(`  Status: ${c.status}`);
    console.log(`  Dates: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);
    console.log(`  Active ads: ${c.ads.filter(a => a.is_active).length}/${c.ads.length}`);
    console.log('');
  });

  await prisma.$disconnect();
}

debugCampaignActivation().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});