const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkPendingCampaigns() {
  const campaigns = await prisma.adCampaign.findMany({
    where: {
      status: 'pending'
    },
    orderBy: {
      created_at: 'desc'
    }
  });
  
  console.log('Pending campaigns:');
  if (campaigns.length === 0) {
    console.log('  None');
  } else {
    campaigns.forEach(c => {
      console.log('  #', c.id, ':', c.title, '(created:', c.created_at, ')');
    });
  }
  
  await prisma.$disconnect();
}

checkPendingCampaigns().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});