const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createMoreAdsForApprovedCampaigns() {
  try {
    console.log('🎨 Création de publicités supplémentaires pour les campagnes approuvées...\n');

    const now = new Date();

    // Récupérer toutes les campagnes approuvées ou actives avec paiement effectué
    const approvedCampaigns = await prisma.adCampaign.findMany({
      where: {
        OR: [
          { status: 'approved' },
          { status: 'active' }
        ],
        payment_status: 'paid'
      },
      include: {
        shop: {
          select: {
            name: true
          }
        },
        ads: true
      },
      orderBy: {
        id: 'asc'
      }
    });

    console.log(`📊 Campagnes approuvées trouvées: ${approvedCampaigns.length}\n`);

    for (const campaign of approvedCampaigns) {
      console.log(`\n📢 Campagne #${campaign.id}: "${campaign.title}"`);
      console.log(`   Shop: ${campaign.shop.name}`);
      console.log(`   Status: ${campaign.status}`);
      console.log(`   Publicités actuelles: ${campaign.ads.length}`);

      // Déterminer le statut des nouvelles publicités
      const adStatus = campaign.status === 'active' ? 'active' : 'approved';
      const isActive = campaign.status === 'active';

      // Compter les publicités par placement
      const homeAds = campaign.ads.filter(ad => ad.placement === 'home').length;
      const sidebarAds = campaign.ads.filter(ad => ad.placement === 'sidebar').length;

      console.log(`   - Home placement: ${homeAds}`);
      console.log(`   - Sidebar placement: ${sidebarAds}`);

      // Créer des publicités supplémentaires pour avoir au moins 5 publicités 'home'
      const adsToCreate = [];
      const targetHomeAds = 5;
      const adsNeeded = Math.max(0, targetHomeAds - homeAds);

      if (adsNeeded > 0) {
        console.log(`   → Création de ${adsNeeded} publicité(s) supplémentaire(s)...\n`);

        // Templates de publicités variées
        const adTemplates = [
          {
            title: `🔥 ${campaign.title} - Offre Limitée`,
            content: `Ne manquez pas cette opportunité exceptionnelle ! ${campaign.description || 'Offre limitée dans le temps.'}`,
            placement: 'home'
          },
          {
            title: `⚡ ${campaign.title} - Flash Sale`,
            content: `Profitez de nos prix imbattables ! ${campaign.description || 'Promotion exclusive.'}`,
            placement: 'home'
          },
          {
            title: `🎯 ${campaign.title} - Spécial`,
            content: `Une occasion à ne pas manquer ! ${campaign.description || 'Découvrez nos produits.'}`,
            placement: 'home'
          },
          {
            title: `✨ ${campaign.title} - Nouveauté`,
            content: `Découvrez nos dernières offres ! ${campaign.description || 'Venez voir nos produits.'}`,
            placement: 'home'
          },
          {
            title: `💎 ${campaign.title} - Premium`,
            content: `Qualité et prix exceptionnels ! ${campaign.description || 'Offre spéciale.'}`,
            placement: 'home'
          }
        ];

        // Créer les publicités
        for (let i = 0; i < Math.min(adsNeeded, adTemplates.length); i++) {
          const template = adTemplates[i];
          
          const newAd = await prisma.ad.create({
            data: {
              campaign_id: campaign.id,
              title: template.title,
              content: template.content,
              image: campaign.image || 'https://via.placeholder.com/1200x600/FF8C00/FFFFFF?text=Promotion',
              target_url: campaign.target_url || 'http://localhost:5173',
              target_age_min: 18,
              target_age_max: 65,
              target_categories: JSON.stringify(['Tous']),
              placement: template.placement,
              cost_model: 'cpc',
              cost_per_click: 50.0,
              status: adStatus,
              is_active: isActive
            }
          });

          console.log(`   ✅ Publicité créée: "${newAd.title}"`);
          console.log(`      ID: ${newAd.id}, Status: ${newAd.status}, Active: ${newAd.is_active}`);
        }
      } else {
        console.log(`   ✅ Nombre suffisant de publicités 'home' (${homeAds}/${targetHomeAds})`);
      }
    }

    console.log('\n' + '='.repeat(80));
    console.log('🎉 Création de publicités terminée!\n');

    // Vérification finale
    console.log('📊 Vérification finale:\n');
    
    for (const campaign of approvedCampaigns) {
      const updatedAds = await prisma.ad.findMany({
        where: {
          campaign_id: campaign.id,
          placement: 'home',
          is_active: true,
          status: 'active'
        }
      });

      console.log(`Campagne #${campaign.id}: "${campaign.title}"`);
      console.log(`  Status: ${campaign.status}`);
      console.log(`  Publicités 'home' actives: ${updatedAds.length}`);
      
      if (campaign.status === 'active' && updatedAds.length > 0) {
        console.log(`  ✅ AFFICHABLE sur la page d'accueil`);
      } else if (campaign.status === 'approved') {
        console.log(`  ⏳ En attente d'activation (date de début)`);
      }
      console.log('');
    }

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createMoreAdsForApprovedCampaigns();
