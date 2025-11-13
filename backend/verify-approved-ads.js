const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function verifyApprovedAds() {
  console.log('===== VERIFICATION: APPROVED CAMPAIGNS WITH HOME ADS =====\n');

  const campaigns = await prisma.adCampaign.findMany({
    where: {
      OR: [
        { status: 'approved' },
        { status: 'active' }
      ],
      payment_status: 'paid'
    },
    include: {
      ads: {
        where: { placement: 'home' }
      }
    },
    orderBy: { id: 'asc' }
  });

  for (const campaign of campaigns) {
    const activeAds = campaign.ads.filter(ad => ad.is_active);
    const inactiveAds = campaign.ads.filter(ad => !ad.is_active);
    
    console.log(`Campaign #${campaign.id}: "${campaign.title}"`);
    console.log(`  Status: ${campaign.status}`);
    console.log(`  Total Home Ads: ${campaign.ads.length}`);
    console.log(`  Active: ${activeAds.length} | Inactive: ${inactiveAds.length}`);
    console.log(`  Start Date: ${campaign.start_date?.toISOString().split('T')[0]}`);
    console.log(`  End Date: ${campaign.end_date?.toISOString().split('T')[0]}`);
    console.log(`  Current Date: ${new Date().toISOString().split('T')[0]}`);
    
    if (activeAds.length > 0) {
      console.log(`  ✅ This campaign has active ads displaying on homepage`);
    } else {
      console.log(`  ⏳ Waiting for start date or needs activation`);
    }
    console.log('');
  }

  // Check what the API will return
  const now = new Date();
  const apiAds = await prisma.ad.findMany({
    where: {
      placement: 'home',
      is_active: true,
      status: 'active',
      campaign: {
        status: 'active',
        payment_status: 'paid',
        start_date: { lte: now },
        end_date: { gte: now }
      }
    },
    include: {
      campaign: {
        select: { title: true, id: true }
      }
    }
  });

  console.log('\n===== API WILL RETURN THESE ADS =====');
  console.log(`Total Active Ads for Homepage: ${apiAds.length}`);
  apiAds.forEach(ad => {
    console.log(`  - Ad #${ad.id}: "${ad.title}" from Campaign #${ad.campaign.id} "${ad.campaign.title}"`);
  });

  await prisma.$disconnect();
}

verifyApprovedAds().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});
