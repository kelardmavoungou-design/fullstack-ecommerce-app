const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCampaignDates() {
  const now = new Date();
  console.log('Current date:', now.toISOString().split('T')[0]);
  console.log('===== CAMPAIGN DATES =====\n');
  
  const campaigns = await prisma.adCampaign.findMany({
    where: {
      OR: [
        { status: 'approved' },
        { status: 'active' }
      ]
    }
  });

  campaigns.forEach(c => {
    const startDate = new Date(c.start_date);
    const endDate = new Date(c.end_date);
    const isActive = now >= startDate && now <= endDate;
    
    console.log(`Campaign #${c.id}: "${c.title}"`);
    console.log(`  Status: ${c.status}`);
    console.log(`  Dates: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);
    console.log(`  Should be active: ${isActive ? 'YES' : 'NO'}`);
    console.log('');
  });

  await prisma.$disconnect();
}

checkCampaignDates().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});