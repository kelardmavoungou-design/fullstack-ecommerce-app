const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testPendingAndApproved() {
  try {
    // Test the query that would be used in the getPendingAndApprovedCampaigns function
    const campaigns = await prisma.adCampaign.findMany({
      where: {
        OR: [
          { status: 'pending' },
          { 
            status: 'approved',
            ads: {
              some: {
                is_active: false
              }
            }
          }
        ]
      },
      include: {
        shop: {
          select: { 
            name: true, 
            seller: { 
              select: { 
                full_name: true, 
                email: true 
              } 
            } 
          }
        },
        ads: {
          where: {
            placement: 'home'
          }
        }
      },
      orderBy: { submitted_at: 'asc' }
    });

    console.log('Found campaigns:', campaigns.length);
    campaigns.forEach(c => {
      console.log(`  #${c.id}: "${c.title}" (status: ${c.status}, ads: ${c.ads.length})`);
    });
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testPendingAndApproved();