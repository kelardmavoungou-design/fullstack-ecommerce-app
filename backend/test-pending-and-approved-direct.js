// Test the new API endpoint using a direct database approach
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testGetPendingAndApprovedCampaigns() {
  try {
    // Simulate the logic from the controller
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

    // Add action_type as in the controller
    const formattedCampaigns = campaigns.map(campaign => ({
      ...campaign,
      action_type: campaign.status === 'pending' ? 'approve' : 'activate_ads'
    }));

    console.log('Campaigns found:', formattedCampaigns.length);
    formattedCampaigns.forEach(c => {
      console.log(`  #${c.id}: "${c.title}" (status: ${c.status}, action: ${c.action_type})`);
      console.log(`    Shop: ${c.shop.name}`);
      console.log(`    Seller: ${c.shop.seller.full_name}`);
      console.log(`    Ads: ${c.ads.length}`);
      console.log('');
    });
    
    return formattedCampaigns;
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testGetPendingAndApprovedCampaigns();