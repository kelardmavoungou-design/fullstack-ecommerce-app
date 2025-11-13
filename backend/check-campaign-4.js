const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCampaign4() {
  const campaign = await prisma.adCampaign.findUnique({
    where: { id: 4 }
  });
  
  console.log('Campaign #4:');
  console.log('  Title:', campaign.title);
  console.log('  Status:', campaign.status);
  console.log('  Start date (DB):', campaign.start_date);
  console.log('  Start date (local):', new Date(campaign.start_date).toLocaleString());
  console.log('  Start date (ISO):', new Date(campaign.start_date).toISOString());
  
  const now = new Date();
  console.log('  Current time (local):', now.toLocaleString());
  console.log('  Current time (ISO):', now.toISOString());
  
  // Check if campaign should be active
  const startDate = new Date(campaign.start_date);
  const shouldStart = startDate <= now;
  
  console.log('  Should start:', shouldStart ? 'YES' : 'NO');
  
  await prisma.$disconnect();
}

checkCampaign4().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});