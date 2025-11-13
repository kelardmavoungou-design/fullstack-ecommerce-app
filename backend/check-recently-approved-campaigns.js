const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkRecentlyApprovedCampaigns() {
  const campaigns = await prisma.adCampaign.findMany({
    where: {
      status: 'approved'
    },
    orderBy: {
      approved_at: 'desc'
    },
    take: 5
  });
  
  console.log('Recently approved campaigns:');
  campaigns.forEach(c => {
    console.log(`  #${c.id}: "${c.title}" (approved: ${c.approved_at})`);
  });
  
  await prisma.$disconnect();
}

checkRecentlyApprovedCampaigns().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});