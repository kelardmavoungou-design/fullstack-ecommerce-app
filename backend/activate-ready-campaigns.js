const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function activateReadyCampaigns() {
  try {
    console.log('🔄 Checking for campaigns ready to activate...\n');

    const now = new Date();
    console.log(`Current time: ${now.toISOString()}\n`);

    // Find approved campaigns whose start date has arrived
    const readyCampaigns = await prisma.adCampaign.findMany({
      where: {
        status: 'approved',
        start_date: { lte: now },
        end_date: { gte: now }
      },
      include: {
        shop: {
          select: {
            name: true
          }
        },
        ads: {
          select: {
            id: true,
            title: true,
            status: true,
            is_active: true
          }
        }
      }
    });

    console.log(`Found ${readyCampaigns.length} campaign(s) ready to activate\n`);

    if (readyCampaigns.length === 0) {
      console.log('✅ No campaigns need activation at this time.');
      return;
    }

    for (const campaign of readyCampaigns) {
      console.log(`\n📢 Activating Campaign #${campaign.id}: "${campaign.title}"`);
      console.log(`   Shop: ${campaign.shop.name}`);
      console.log(`   Start Date: ${campaign.start_date}`);
      console.log(`   End Date: ${campaign.end_date}`);
      console.log(`   Current Ads: ${campaign.ads.length}`);

      // Update campaign status to active
      await prisma.adCampaign.update({
        where: { id: campaign.id },
        data: {
          status: 'active',
          last_status_change: now
        }
      });

      console.log(`   ✅ Campaign status updated to 'active'`);

      // Activate all ads in this campaign (except rejected ones)
      if (campaign.ads.length > 0) {
        const adsToActivate = campaign.ads.filter(ad => ad.status !== 'rejected');
        
        await prisma.ad.updateMany({
          where: {
            campaign_id: campaign.id,
            status: { not: 'rejected' }
          },
          data: {
            status: 'active',
            is_active: true
          }
        });

        console.log(`   ✅ ${adsToActivate.length} ad(s) activated`);
        
        adsToActivate.forEach(ad => {
          console.log(`      - "${ad.title}" (ID: ${ad.id})`);
        });
      } else {
        console.log(`   ⚠️ No ads to activate (campaign has no ads)`);
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('🎉 Campaign activation complete!\n');

    // Verify results
    console.log('📊 Final Status:\n');
    const activeCampaigns = await prisma.adCampaign.findMany({
      where: {
        status: 'active',
        end_date: { gte: now }
      },
      include: {
        shop: {
          select: {
            name: true
          }
        },
        ads: {
          where: {
            is_active: true
          },
          select: {
            id: true,
            title: true,
            placement: true
          }
        }
      }
    });

    console.log(`Total active campaigns: ${activeCampaigns.length}\n`);
    activeCampaigns.forEach(campaign => {
      console.log(`Campaign #${campaign.id}: "${campaign.title}"`);
      console.log(`  Shop: ${campaign.shop.name}`);
      console.log(`  Active Ads: ${campaign.ads.length}`);
      campaign.ads.forEach(ad => {
        console.log(`    - ${ad.title} (Placement: ${ad.placement})`);
      });
      console.log('');
    });

    console.log('✨ These ads should now be visible on the homepage!');
    console.log('   Visit: http://localhost:5173\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

activateReadyCampaigns();
