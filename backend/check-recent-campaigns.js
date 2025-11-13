const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkRecentCampaigns() {
  const campaigns = await prisma.adCampaign.findMany({
    orderBy: {
      created_at: 'desc'
    },
    take: 5
  });
  
  console.log('Recently created campaigns:');
  campaigns.forEach(c => {
    console.log(`  #${c.id}: "${c.title}" (created: ${c.created_at})`);
  });
  
  await prisma.$disconnect();
}

checkRecentCampaigns().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});