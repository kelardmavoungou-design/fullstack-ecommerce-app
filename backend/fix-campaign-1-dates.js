const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixCampaign1() {
  try {
    console.log('🔧 Fixing Campaign #1 dates and status...\n');

    const now = new Date();
    const endDate = new Date(now);
    endDate.setDate(endDate.getDate() + 30); // 30 days from now

    // Update campaign #1
    const updatedCampaign = await prisma.adCampaign.update({
      where: { id: 1 },
      data: {
        start_date: now,
        end_date: endDate,
        status: 'active',
        last_status_change: now
      }
    });

    console.log('✅ Campaign #1 updated!');
    console.log(`   New Start Date: ${updatedCampaign.start_date}`);
    console.log(`   New End Date: ${updatedCampaign.end_date}`);
    console.log(`   New Status: ${updatedCampaign.status}`);
    console.log('');

    // Verify ads are still active
    const ads = await prisma.ad.findMany({
      where: { campaign_id: 1 }
    });

    console.log(`📊 Ads Status:`);
    ads.forEach(ad => {
      console.log(`   Ad #${ad.id}: ${ad.title}`);
      console.log(`      Status: ${ad.status}, Active: ${ad.is_active}, Placement: ${ad.placement}`);
    });
    console.log('');

    // Test if ads are now selectable
    const selectableAds = await prisma.ad.findMany({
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
            title: true
          }
        }
      }
    });

    const campaign1Ads = selectableAds.filter(ad => ad.campaign_id === 1);
    
    console.log('🎉 RESULTS:');
    console.log(`   Total selectable homepage ads: ${selectableAds.length}`);
    console.log(`   Campaign #1 ads in selection: ${campaign1Ads.length}`);
    console.log('');

    if (campaign1Ads.length > 0) {
      console.log('✅ SUCCESS! Campaign #1 ads should now display on the homepage!');
      console.log('\nAds that will display:');
      campaign1Ads.forEach(ad => {
        console.log(`   - "${ad.title}"`);
      });
      console.log('\n🌐 Visit http://localhost:5173 to see the ads!');
    } else {
      console.log('❌ Still not selectable. Check the diagnosis above.');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixCampaign1();
