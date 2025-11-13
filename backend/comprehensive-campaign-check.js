const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function comprehensiveCampaignCheck() {
  console.log('===== COMPREHENSIVE CAMPAIGN CHECK =====\n');
  
  const now = new Date();
  console.log('Current time:', now.toISOString());
  console.log('Current date:', now.toISOString().split('T')[0]);
  console.log('');
  
  // Get all campaigns with their ads
  const campaigns = await prisma.adCampaign.findMany({
    include: {
      ads: {
        where: {
          placement: 'home'
        }
      }
    },
    orderBy: {
      id: 'asc'
    }
  });
  
  console.log('===== ALL CAMPAIGNS =====');
  campaigns.forEach(c => {
    const startDate = new Date(c.start_date);
    const endDate = new Date(c.end_date);
    const isActive = c.status === 'active';
    const isApproved = c.status === 'approved';
    const shouldStart = startDate <= now;
    const shouldEnd = endDate >= now;
    
    console.log(`Campaign #${c.id}: "${c.title}"`);
    console.log(`  Status: ${c.status}`);
    console.log(`  Payment: ${c.payment_status}`);
    console.log(`  Dates: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);
    console.log(`  Should be active: ${shouldStart && shouldEnd ? 'YES' : 'NO'}`);
    console.log(`  Active ads: ${c.ads.filter(a => a.is_active).length}/${c.ads.length}`);
    
    if (c.ads.length > 0) {
      console.log(`  Ads:`);
      c.ads.forEach(a => {
        console.log(`    Ad #${a.id}: "${a.title}" (${a.is_active ? 'ACTIVE' : 'INACTIVE'})`);
      });
    }
    
    console.log('');
  });
  
  // Check what ads would be served
  console.log('===== ADS THAT WOULD BE SERVED =====');
  const servedAds = await prisma.ad.findMany({
    where: {
      placement: 'home',
      is_active: true,
      campaign: {
        status: 'active',
        start_date: { lte: now },
        end_date: { gte: now }
      }
    },
    include: {
      campaign: true
    }
  });
  
  console.log(`Total ads that would be served: ${servedAds.length}`);
  servedAds.forEach(a => {
    console.log(`  Ad #${a.id}: "${a.title}" from Campaign #${a.campaign_id} "${a.campaign.title}"`);
  });
  
  await prisma.$disconnect();
}

comprehensiveCampaignCheck().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});