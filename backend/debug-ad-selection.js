const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function debugAdSelection() {
  try {
    const now = new Date();
    
    console.log('🔍 Debugging Ad Selection Process...\n');
    console.log(`Current time: ${now.toISOString()}\n`);

    // Step 1: Check all ads with placement = 'home'
    console.log('Step 1: All ads with placement = "home"');
    const homeAds = await prisma.ad.findMany({
      where: {
        placement: 'home'
      },
      select: {
        id: true,
        title: true,
        is_active: true,
        status: true,
        campaign_id: true
      }
    });
    console.log(`   Found ${homeAds.length} ads`);
    homeAds.forEach(ad => {
      console.log(`   - Ad #${ad.id} (Campaign #${ad.campaign_id}): is_active=${ad.is_active}, status=${ad.status}`);
    });
    console.log('');

    // Step 2: Filter by is_active = true
    console.log('Step 2: Filter by is_active = true');
    const activeHomeAds = homeAds.filter(ad => ad.is_active);
    console.log(`   ${activeHomeAds.length} ads pass this filter`);
    activeHomeAds.forEach(ad => {
      console.log(`   - Ad #${ad.id}`);
    });
    console.log('');

    // Step 3: Check campaign status for these ads
    console.log('Step 3: Check campaign details for each ad');
    for (const ad of activeHomeAds) {
      const campaign = await prisma.adCampaign.findUnique({
        where: { id: ad.campaign_id },
        select: {
          id: true,
          title: true,
          status: true,
          start_date: true,
          end_date: true
        }
      });
      
      console.log(`   Ad #${ad.id} → Campaign #${campaign.id}:`);
      console.log(`      Title: "${campaign.title}"`);
      console.log(`      Status: ${campaign.status} (need: 'active')`);
      console.log(`      Start: ${campaign.start_date} (need: <= ${now})`);
      console.log(`      End: ${campaign.end_date} (need: >= ${now})`);
      
      const statusMatch = campaign.status === 'active';
      const startMatch = campaign.start_date <= now;
      const endMatch = campaign.end_date >= now;
      
      console.log(`      ✓ Status match: ${statusMatch ? '✅' : '❌'}`);
      console.log(`      ✓ Start date match: ${startMatch ? '✅' : '❌'}`);
      console.log(`      ✓ End date match: ${endMatch ? '✅' : '❌'}`);
      console.log(`      SELECTABLE: ${statusMatch && startMatch && endMatch ? '✅ YES' : '❌ NO'}`);
      console.log('');
    }

    // Step 4: Run the actual Prisma query
    console.log('Step 4: Running actual Prisma selection query...');
    const selectedAds = await prisma.ad.findMany({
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
        campaign: {
          select: {
            id: true,
            title: true,
            status: true,
            start_date: true,
            end_date: true
          }
        }
      }
    });

    console.log(`   Query returned ${selectedAds.length} ads\n`);
    selectedAds.forEach(ad => {
      console.log(`   - Ad #${ad.id}: "${ad.title}"`);
      console.log(`     Campaign: "${ad.campaign.title}" (Status: ${ad.campaign.status})`);
    });
    console.log('');

    // Check specifically for Campaign #1 ads
    const campaign1Ads = selectedAds.filter(ad => ad.campaign_id === 1);
    if (campaign1Ads.length > 0) {
      console.log('✅ Campaign #1 ads ARE being selected!');
    } else {
      console.log('❌ Campaign #1 ads are NOT being selected.');
      console.log('\n   Checking Campaign #1 directly...');
      
      const campaign1 = await prisma.adCampaign.findUnique({
        where: { id: 1 },
        include: {
          ads: {
            where: {
              placement: 'home',
              is_active: true
            }
          }
        }
      });
      
      console.log(`   Campaign #1 status: ${campaign1.status}`);
      console.log(`   Campaign #1 start_date: ${campaign1.start_date}`);
      console.log(`   Campaign #1 end_date: ${campaign1.end_date}`);
      console.log(`   Campaign #1 active home ads: ${campaign1.ads.length}`);
    }

  } catch (error) {
    console.error('❌ Error:', error);
    console.error(error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

debugAdSelection();
