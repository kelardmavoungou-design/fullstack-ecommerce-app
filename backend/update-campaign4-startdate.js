const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateCampaignStartDate() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  await prisma.adCampaign.update({
    where: { id: 4 },
    data: { 
      start_date: today 
    }
  });
  
  console.log('Updated campaign #4 start date to today');
  
  await prisma.$disconnect();
}

updateCampaignStartDate();