const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkApprovedCampaigns() {
  try {
    console.log('🔍 Checking all campaigns...\n');

    const allCampaigns = await prisma.adCampaign.findMany({
      include: {
        ads: {
          select: {
            id: true,
            title: true,
            status: true,
            is_active: true
          }
        },
        shop: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        id: 'asc'
      }
    });

    console.log(`Found ${allCampaigns.length} total campaigns\n`);
    console.log('='.repeat(80));

    allCampaigns.forEach(campaign => {
      console.log(`\nCampaign ID: ${campaign.id}`);
      console.log(`Title: ${campaign.title}`);
      console.log(`Shop: ${campaign.shop?.name || 'N/A'}`);
      console.log(`Status: ${campaign.status}`);
      console.log(`Start Date: ${campaign.start_date}`);
      console.log(`End Date: ${campaign.end_date}`);
      console.log(`Total Budget: ${campaign.total_budget} F CFA`);
      console.log(`Payment Status: ${campaign.payment_status}`);
      console.log(`Number of Ads: ${campaign.ads.length}`);
      
      if (campaign.ads.length > 0) {
        console.log('\nAds in this campaign:');
        campaign.ads.forEach(ad => {
          console.log(`  - Ad #${ad.id}: "${ad.title}"`);
          console.log(`    Status: ${ad.status}, Active: ${ad.is_active}`);
        });
      }
      
      console.log('-'.repeat(80));
    });

    // Count by status
    console.log('\n📊 Campaign Status Summary:');
    const statusCounts = {};
    allCampaigns.forEach(c => {
      statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
    });
    
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`  ${status}: ${count}`);
    });

    // Check for approved campaigns specifically
    const approvedCampaigns = allCampaigns.filter(c => c.status === 'approved');
    if (approvedCampaigns.length > 0) {
      console.log(`\n✅ Found ${approvedCampaigns.length} approved campaign(s)`);
      approvedCampaigns.forEach(c => {
        console.log(`   - Campaign #${c.id}: "${c.title}"`);
      });
    } else {
      console.log('\n⚠️ No approved campaigns found');
    }

    // Check for active campaigns
    const activeCampaigns = allCampaigns.filter(c => c.status === 'active');
    if (activeCampaigns.length > 0) {
      console.log(`\n✅ Found ${activeCampaigns.length} active campaign(s)`);
      activeCampaigns.forEach(c => {
        console.log(`   - Campaign #${c.id}: "${c.title}"`);
        const activeAds = c.ads.filter(ad => ad.status === 'active' && ad.is_active);
        console.log(`     Active ads: ${activeAds.length}/${c.ads.length}`);
      });
    } else {
      console.log('\n⚠️ No active campaigns found');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

checkApprovedCampaigns();
