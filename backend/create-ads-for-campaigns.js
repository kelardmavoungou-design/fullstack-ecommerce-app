const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createAdsForCampaigns() {
  try {
    console.log('🎨 Creating ads for campaigns without ads...\n');

    // Find campaigns that have no ads
    const campaignsWithoutAds = await prisma.adCampaign.findMany({
      where: {
        ads: {
          none: {}
        },
        status: {
          in: ['approved', 'active']
        }
      },
      include: {
        shop: {
          select: {
            name: true
          }
        }
      }
    });

    console.log(`Found ${campaignsWithoutAds.length} campaign(s) without ads\n`);

    if (campaignsWithoutAds.length === 0) {
      console.log('✅ All campaigns already have ads!');
      return;
    }

    // Create ads for each campaign
    for (const campaign of campaignsWithoutAds) {
      console.log(`\n📢 Creating ads for Campaign #${campaign.id}: "${campaign.title}"`);
      console.log(`   Shop: ${campaign.shop.name}`);
      console.log(`   Status: ${campaign.status}`);

      // Determine ad status based on campaign status
      const adStatus = campaign.status === 'active' ? 'active' : 'approved';
      const isActive = campaign.status === 'active';

      // Create 1-3 ads for this campaign
      const adsToCreate = [
        {
          title: `${campaign.title} - Offre Principale`,
          content: campaign.description || `Découvrez notre promotion exceptionnelle ! ${campaign.title}`,
          image: campaign.image || 'https://via.placeholder.com/1200x600/FF8C00/FFFFFF?text=Promotion',
          target_url: campaign.target_url || 'http://localhost:5173',
          placement: 'home'
        },
        {
          title: `🎁 ${campaign.title}`,
          content: `Ne manquez pas cette opportunité ! ${campaign.description || 'Offre limitée.'}`,
          image: campaign.image || 'https://via.placeholder.com/1200x600/4169E1/FFFFFF?text=Offre+Speciale',
          target_url: campaign.target_url || 'http://localhost:5173',
          placement: 'home'
        },
        {
          title: `⭐ ${campaign.title} - Derniers jours`,
          content: 'Profitez-en maintenant avant la fin de la promotion !',
          image: campaign.image || 'https://via.placeholder.com/1200x600/32CD32/FFFFFF?text=Derniers+Jours',
          target_url: campaign.target_url || 'http://localhost:5173',
          placement: 'sidebar'
        }
      ];

      for (const adData of adsToCreate) {
        const ad = await prisma.ad.create({
          data: {
            campaign_id: campaign.id,
            title: adData.title,
            content: adData.content,
            image: adData.image,
            target_url: adData.target_url,
            target_age_min: 18,
            target_age_max: 65,
            target_categories: JSON.stringify(['Tous']),
            placement: adData.placement,
            cost_model: 'cpc',
            cost_per_click: 50.0,
            status: adStatus,
            is_active: isActive
          }
        });

        console.log(`   ✅ Ad created: "${ad.title}" (ID: ${ad.id}, Status: ${ad.status}, Active: ${ad.is_active})`);
      }

      console.log(`   ✨ Created 3 ads for campaign #${campaign.id}`);
    }

    console.log('\n' + '='.repeat(80));
    console.log('🎉 Success! Ads created for all campaigns.\n');

    // Verify results
    console.log('📊 Verification:\n');
    const allCampaigns = await prisma.adCampaign.findMany({
      where: {
        status: {
          in: ['approved', 'active']
        }
      },
      include: {
        ads: {
          select: {
            id: true,
            title: true,
            status: true,
            is_active: true
          }
        },
        shop: {
          select: {
            name: true
          }
        }
      }
    });

    allCampaigns.forEach(campaign => {
      console.log(`Campaign #${campaign.id}: "${campaign.title}"`);
      console.log(`  Shop: ${campaign.shop.name}`);
      console.log(`  Status: ${campaign.status}`);
      console.log(`  Ads: ${campaign.ads.length}`);
      if (campaign.ads.length > 0) {
        campaign.ads.forEach(ad => {
          console.log(`    - ${ad.title} (Status: ${ad.status}, Active: ${ad.is_active})`);
        });
      }
      console.log('');
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdsForCampaigns();
