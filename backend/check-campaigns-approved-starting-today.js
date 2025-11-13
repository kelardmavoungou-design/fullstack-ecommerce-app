const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCampaignsApprovedAndStartingToday() {
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  
  console.log('Checking for campaigns approved today and starting today...');
  console.log('Date range:', startOfDay.toISOString(), 'to', endOfDay.toISOString());
  
  const campaigns = await prisma.adCampaign.findMany({
    where: {
      status: 'approved',
      approved_at: {
        gte: startOfDay,
        lte: endOfDay
      },
      start_date: {
        gte: startOfDay,
        lte: endOfDay
      }
    }
  });
  
  console.log('Found', campaigns.length, 'campaigns');
  campaigns.forEach(c => {
    console.log('  #', c.id, ':', c.title);
  });
  
  await prisma.$disconnect();
}

checkCampaignsApprovedAndStartingToday().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});