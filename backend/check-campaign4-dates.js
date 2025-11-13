const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCampaignDates() {
  const now = new Date();
  console.log('Current time:', now.toISOString());
  
  const campaign4 = await prisma.adCampaign.findUnique({
    where: { id: 4 }
  });
  
  console.log('Campaign #4 start date:', new Date(campaign4.start_date).toISOString());
  console.log('Campaign #4 end date:', new Date(campaign4.end_date).toISOString());
  console.log('Start date <= now:', new Date(campaign4.start_date) <= now);
  console.log('End date >= now:', new Date(campaign4.end_date) >= now);
  
  await prisma.$disconnect();
}

checkCampaignDates();