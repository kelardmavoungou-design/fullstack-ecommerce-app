const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkApprovedCampaignsWithInactiveAds() {
  try {
    const campaigns = await prisma.adCampaign.findMany({
      where: { 
        status: 'approved',
        ads: {
          some: {
            is_active: false
          }
        }
      }
    });
    
    console.log('Approved campaigns with inactive ads:', campaigns.length);
    campaigns.forEach(c => {
      console.log(`  #${c.id}: "${c.title}"`);
    });
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkApprovedCampaignsWithInactiveAds();