const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCampaignsStartingToday() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  console.log('Today:', today.toISOString().split('T')[0]);
  console.log('Tomorrow:', tomorrow.toISOString().split('T')[0]);
  
  const campaigns = await prisma.adCampaign.findMany({
    where: {
      status: 'approved',
      start_date: {
        gte: today,
        lt: tomorrow
      }
    }
  });
  
  console.log('\nCampaigns starting today:');
  if (campaigns.length === 0) {
    console.log('  None');
  } else {
    campaigns.forEach(c => {
      console.log(`  #${c.id}: "${c.title}"`);
    });
  }
  
  await prisma.$disconnect();
}

checkCampaignsStartingToday().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});