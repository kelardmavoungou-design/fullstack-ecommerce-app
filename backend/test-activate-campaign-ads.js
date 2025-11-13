const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testActivateCampaignAds(campaignId) {
  try {
    console.log(`Activating ads for campaign #${campaignId}...`);
    
    // Get campaign before activation
    const campaignBefore = await prisma.adCampaign.findUnique({
      where: { id: campaignId },
      include: { ads: true }
    });
    
    console.log(`Before activation:`);
    console.log(`  Campaign status: ${campaignBefore.status}`);
    console.log(`  Active ads: ${campaignBefore.ads.filter(a => a.is_active).length}/${campaignBefore.ads.length}`);
    
    // Activate all ads for the campaign
    await prisma.ad.updateMany({
      where: {
        campaign_id: campaignId,
        status: { not: 'rejected' }
      },
      data: {
        status: 'active',
        is_active: true
      }
    });
    
    // If campaign is approved, update it to active
    if (campaignBefore.status === 'approved') {
      await prisma.adCampaign.update({
        where: { id: campaignId },
        data: {
          status: 'active',
          last_status_change: new Date()
        }
      });
    }
    
    // Get campaign after activation
    const campaignAfter = await prisma.adCampaign.findUnique({
      where: { id: campaignId },
      include: { ads: true }
    });
    
    console.log(`After activation:`);
    console.log(`  Campaign status: ${campaignAfter.status}`);
    console.log(`  Active ads: ${campaignAfter.ads.filter(a => a.is_active).length}/${campaignAfter.ads.length}`);
    
    console.log('✅ Activation successful!');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Test with campaign #4 "LAST TRY"
testActivateCampaignAds(4);