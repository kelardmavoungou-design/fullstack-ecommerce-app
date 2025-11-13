const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkPendingCampaigns() {
  try {
    const campaigns = await prisma.adCampaign.findMany({
      where: { 
        status: 'pending' 
      }
    });
    
    console.log('Pending campaigns:', campaigns.length);
    campaigns.forEach(c => {
      console.log(`  #${c.id}: "${c.title}"`);
    });
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkPendingCampaigns();