const { PrismaClient } = require('@prisma/client');
const { selectAd, getAdsForUser } = require('../services/adService');
const prisma = new PrismaClient();

// Obtenir les boutiques de l'utilisateur pour créer des campagnes
const getUserShops = async (req, res) => {
  try {
    const userId = req.user.id;

    const shops = await prisma.shop.findMany({
      where: {
        seller_id: userId,
        is_active: true
      },
      select: {
        id: true,
        name: true,
        description: true,
        logo: true,
        created_at: true
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ shops });

  } catch (error) {
    console.error('Erreur lors de la récupération des boutiques:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir les produits de l'utilisateur pour créer des campagnes
const getUserProducts = async (req, res) => {
  try {
    const userId = req.user.id;

    const products = await prisma.product.findMany({
      where: {
        shop: {
          seller_id: userId
        },
        is_active: true
      },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        image: true,
        category: true,
        shop: {
          select: {
            name: true
          }
        },
        created_at: true
      },
      orderBy: { created_at: 'desc' }
    });

    // Formater les produits pour inclure le nom de la boutique
    const formattedProducts = products.map(product => ({
      ...product,
      boutique: product.shop?.name || 'Boutique inconnue'
    }));

    res.json({ products: formattedProducts });

  } catch (error) {
    console.error('Erreur lors de la récupération des produits:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Créer une nouvelle campagne publicitaire
const createCampaign = async (req, res) => {
  try {
    const { shop_id, title, description, image, target_url, start_date, end_date } = req.body;
    const userId = req.user.id;

    // Validation des champs obligatoires
    if (!shop_id || !title || !image || !target_url || !start_date || !end_date) {
      return res.status(400).json({ message: 'Tous les champs obligatoires doivent être remplis' });
    }

    // Validation titre (5-100 caractères)
    if (title.length < 5 || title.length > 100) {
      return res.status(400).json({ message: 'Le titre doit contenir entre 5 et 100 caractères' });
    }

    // Validation description (10-500 caractères)
    if (description && (description.length < 10 || description.length > 500)) {
      return res.status(400).json({ message: 'La description doit contenir entre 10 et 500 caractères' });
    }

    // Validation URL
    if (!target_url.startsWith('http://') && !target_url.startsWith('https://')) {
      return res.status(400).json({ message: 'L\'URL de destination doit commencer par http:// ou https://' });
    }

    // Vérifier que l'utilisateur possède la boutique
    const shop = await prisma.shop.findFirst({
      where: {
        id: parseInt(shop_id),
        seller_id: userId
      }
    });

    if (!shop) {
      return res.status(403).json({ message: 'Vous n\'avez pas accès à cette boutique' });
    }

    // Convertir les dates
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Validation des dates
    if (startDate < today) {
      return res.status(400).json({ message: 'La date de début doit être aujourd\'hui ou dans le futur' });
    }

    if (endDate <= startDate) {
      return res.status(400).json({ message: 'La date de fin doit être après la date de début' });
    }

    // Calculer la durée en jours
    const durationMs = endDate - startDate;
    const durationDays = Math.ceil(durationMs / (1000 * 60 * 60 * 24));

    // Vérifier la durée minimum (2 jours)
    if (durationDays < 2) {
      return res.status(400).json({ message: 'La durée minimum d\'une campagne est de 2 jours' });
    }

    // Calculer le budget total (1000 F CFA par semaine)
    const weeksCount = durationDays / 7;
    const totalBudget = Math.ceil(weeksCount * 1000);

    // Créer la campagne en brouillon
    const campaign = await prisma.adCampaign.create({
      data: {
        shop_id: parseInt(shop_id),
        title,
        description: description || null,
        image,
        target_url,
        budget_type: 'total',
        total_budget: totalBudget,
        daily_budget: null,
        start_date: startDate,
        end_date: endDate,
        status: 'draft',
        payment_status: 'unpaid'
      }
    });

    res.status(201).json({
      message: 'Campagne créée avec succès',
      campaign: {
        ...campaign,
        duration_days: durationDays,
        price_info: {
          duration: durationDays,
          weeks: weeksCount.toFixed(1),
          total_price: totalBudget,
          price_per_week: 1000
        }
      }
    });

  } catch (error) {
    console.error('Erreur lors de la création de la campagne:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir toutes les campagnes d'un vendeur
const getCampaigns = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, page = 1, limit = 10 } = req.query;

    const where = {
      shop: {
        seller_id: userId
      }
    };

    if (status) {
      where.status = status;
    }

    const campaigns = await prisma.adCampaign.findMany({
      where,
      include: {
        shop: {
          select: { name: true }
        },
        ads: {
          select: {
            id: true,
            title: true,
            status: true,
            impressions: {
              select: { id: true }
            },
            clicks: {
              select: { id: true, cost: true }
            }
          }
        },
        _count: {
          select: {
            impressions: true,
            clicks: true
          }
        }
      },
      orderBy: { created_at: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit)
    });

    // Calculer les statistiques pour chaque campagne
    const campaignsWithStats = campaigns.map(campaign => {
      const totalImpressions = campaign.ads.reduce((sum, ad) => sum + ad.impressions.length, 0);
      const totalClicks = campaign.ads.reduce((sum, ad) => sum + ad.clicks.length, 0);
      const totalSpent = campaign.ads.reduce((sum, ad) =>
        sum + ad.clicks.reduce((clickSum, click) => clickSum + parseFloat(click.cost), 0), 0
      );

      return {
        ...campaign,
        stats: {
          impressions: totalImpressions,
          clicks: totalClicks,
          ctr: totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : 0,
          spent: totalSpent.toFixed(2),
          remaining: (parseFloat(campaign.total_budget) - totalSpent).toFixed(2)
        }
      };
    });

    res.json({
      campaigns: campaignsWithStats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des campagnes:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir une campagne spécifique
const getCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const campaign = await prisma.adCampaign.findFirst({
      where: {
        id: parseInt(id),
        shop: {
          seller_id: userId
        }
      },
      include: {
        shop: {
          select: { name: true }
        },
        ads: {
          include: {
            impressions: {
              select: { id: true, created_at: true }
            },
            clicks: {
              select: { id: true, cost: true, created_at: true }
            }
          }
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Calculer les statistiques détaillées
    const stats = {
      totalImpressions: campaign.ads.reduce((sum, ad) => sum + ad.impressions.length, 0),
      totalClicks: campaign.ads.reduce((sum, ad) => sum + ad.clicks.length, 0),
      totalSpent: campaign.ads.reduce((sum, ad) =>
        sum + ad.clicks.reduce((clickSum, click) => clickSum + parseFloat(click.cost), 0), 0
      ),
      ctr: 0,
      dailyStats: []
    };

    stats.ctr = stats.totalImpressions > 0 ? ((stats.totalClicks / stats.totalImpressions) * 100) : 0;

    res.json({ campaign, stats });

  } catch (error) {
    console.error('Erreur lors de la récupération de la campagne:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Mettre à jour une campagne
const updateCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const updateData = req.body;

    // Vérifier que la campagne appartient à l'utilisateur
    const campaign = await prisma.adCampaign.findFirst({
      where: {
        id: parseInt(id),
        shop: {
          seller_id: userId
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Empêcher la modification de certains champs si la campagne est active
    if (campaign.status === 'active' && (updateData.total_budget || updateData.daily_budget)) {
      return res.status(400).json({ message: 'Impossible de modifier le budget d\'une campagne active' });
    }

    const updatedCampaign = await prisma.adCampaign.update({
      where: { id: parseInt(id) },
      data: {
        ...updateData,
        updated_at: new Date()
      }
    });

    res.json({
      message: 'Campagne mise à jour avec succès',
      campaign: updatedCampaign
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour de la campagne:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Supprimer une campagne
const deleteCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Vérifier que la campagne appartient à l'utilisateur
    const campaign = await prisma.adCampaign.findFirst({
      where: {
        id: parseInt(id),
        shop: {
          seller_id: userId
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Empêcher la suppression d'une campagne active
    if (campaign.status === 'active') {
      return res.status(400).json({ message: 'Impossible de supprimer une campagne active' });
    }

    await prisma.adCampaign.delete({
      where: { id: parseInt(id) }
    });

    res.json({ message: 'Campagne supprimée avec succès' });

  } catch (error) {
    console.error('Erreur lors de la suppression de la campagne:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Changer le statut d'une campagne
const updateCampaignStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user.id;

    // Vérifier que la campagne appartient à l'utilisateur
    const campaign = await prisma.adCampaign.findFirst({
      where: {
        id: parseInt(id),
        shop: {
          seller_id: userId
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Validation des transitions de statut
    const validStatuses = ['draft', 'pending', 'active', 'paused', 'completed', 'expired', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Statut invalide' });
    }

    // Logique métier pour les transitions
    if (status === 'active' && campaign.status !== 'pending') {
      return res.status(400).json({ message: 'La campagne doit être en attente pour être activée' });
    }

    const updatedCampaign = await prisma.adCampaign.update({
      where: { id: parseInt(id) },
      data: {
        status,
        updated_at: new Date()
      }
    });

    res.json({
      message: 'Statut de la campagne mis à jour',
      campaign: updatedCampaign
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour du statut:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Créer une publicité dans une campagne
const createAd = async (req, res) => {
  try {
    const { campaign_id, title, content, image, target_url, target_age_min, target_age_max, target_regions, target_categories, placement, cost_model, cost_per_click, cost_per_impression } = req.body;
    const userId = req.user.id;

    // Vérifier que la campagne appartient à l'utilisateur
    const campaign = await prisma.adCampaign.findFirst({
      where: {
        id: parseInt(campaign_id),
        shop: {
          seller_id: userId
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    const ad = await prisma.ad.create({
      data: {
        campaign_id: parseInt(campaign_id),
        title,
        content,
        image,
        target_url,
        target_age_min: target_age_min ? parseInt(target_age_min) : 18,
        target_age_max: target_age_max ? parseInt(target_age_max) : 65,
        target_regions: target_regions ? JSON.stringify(target_regions) : null,
        target_categories: target_categories ? JSON.stringify(target_categories) : null,
        placement,
        cost_model,
        cost_per_click: cost_per_click ? parseFloat(cost_per_click) : null,
        cost_per_impression: cost_per_impression ? parseFloat(cost_per_impression) : null,
        status: 'pending'
      }
    });

    res.status(201).json({
      message: 'Publicité créée avec succès',
      ad
    });

  } catch (error) {
    console.error('Erreur lors de la création de la publicité:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir les publicités d'une campagne
const getAds = async (req, res) => {
  try {
    const { campaignId } = req.params;
    const userId = req.user.id;

    // Vérifier que la campagne appartient à l'utilisateur
    const campaign = await prisma.adCampaign.findFirst({
      where: {
        id: parseInt(campaignId),
        shop: {
          seller_id: userId
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    const ads = await prisma.ad.findMany({
      where: { campaign_id: parseInt(campaignId) },
      include: {
        _count: {
          select: {
            impressions: true,
            clicks: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ ads });

  } catch (error) {
    console.error('Erreur lors de la récupération des publicités:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Mettre à jour une publicité
const updateAd = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const updateData = req.body;

    // Vérifier que la publicité appartient à l'utilisateur
    const ad = await prisma.ad.findFirst({
      where: {
        id: parseInt(id),
        campaign: {
          shop: {
            seller_id: userId
          }
        }
      }
    });

    if (!ad) {
      return res.status(404).json({ message: 'Publicité non trouvée' });
    }

    const updatedAd = await prisma.ad.update({
      where: { id: parseInt(id) },
      data: updateData
    });

    res.json({
      message: 'Publicité mise à jour avec succès',
      ad: updatedAd
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour de la publicité:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Supprimer une publicité
const deleteAd = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Vérifier que la publicité appartient à l'utilisateur
    const ad = await prisma.ad.findFirst({
      where: {
        id: parseInt(id),
        campaign: {
          shop: {
            seller_id: userId
          }
        }
      }
    });

    if (!ad) {
      return res.status(404).json({ message: 'Publicité non trouvée' });
    }

    await prisma.ad.delete({
      where: { id: parseInt(id) }
    });

    res.json({ message: 'Publicité supprimée avec succès' });

  } catch (error) {
    console.error('Erreur lors de la suppression de la publicité:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Approuver une campagne (Super Admin uniquement)
const approveCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Vérifier que l'utilisateur est un superadmin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    // Vérifier le rôle en récupérant le rôle séparément
    const role = await prisma.role.findUnique({
      where: { id: user.role_id }
    });

    if (!role || role.name !== 'superadmin') {
      return res.status(403).json({ message: 'Accès refusé. Droits superadmin requis.' });
    }

    // Vérifier que la campagne existe et est en attente
    const campaign = await prisma.adCampaign.findUnique({
      where: { id: parseInt(id) },
      include: {
        shop: {
          include: {
            seller: true
          }
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    if (campaign.status !== 'pending') {
      return res.status(400).json({ message: 'La campagne n\'est pas en attente de validation' });
    }

    // Vérifier que le paiement a bien été effectué
    if (campaign.payment_status !== 'paid') {
      return res.status(400).json({ message: 'La campagne n\'a pas été payée' });
    }

    const now = new Date();
    const startDate = new Date(campaign.start_date);

    // Déterminer le statut : active si la date de début est passée, sinon approved
    const newStatus = startDate <= now ? 'active' : 'approved';

    // Approuver la campagne
    const updatedCampaign = await prisma.adCampaign.update({
      where: { id: parseInt(id) },
      data: {
        status: newStatus,
        approved_by: userId,
        approved_at: new Date(),
        last_status_change: new Date()
      }
    });

    // Vérifier si des publicités existent déjà pour cette campagne
    const existingAdsCount = await prisma.ad.count({
      where: { campaign_id: parseInt(id) }
    });

    // Si aucune publicité n'existe, en créer automatiquement
    if (existingAdsCount === 0) {
      console.log(`📢 Création automatique de publicités pour la campagne #${id}`);
      
      const adVariants = [
        {
          title: `${campaign.title} - Offre Principale`,
          content: `Découvrez ${campaign.title} - Offres exceptionnelles!`
        },
        {
          title: `🎁 ${campaign.title}`,
          content: `Ne manquez pas ${campaign.title}!`
        },
        {
          title: `🔥 ${campaign.title} - Offre Limitée`,
          content: `Profitez de ${campaign.title} maintenant!`
        },
        {
          title: `⚡ ${campaign.title} - Flash Sale`,
          content: `Vente flash: ${campaign.title}!`
        },
        {
          title: `🎯 ${campaign.title} - Spécial`,
          content: `Offre spéciale: ${campaign.title}`
        }
      ];

      for (const variant of adVariants) {
        await prisma.ad.create({
          data: {
            campaign_id: parseInt(id),
            title: variant.title,
            content: variant.content,
            image: campaign.image || null,
            target_url: `http://localhost:5173/shop/${campaign.shop_id}`,
            placement: 'home',
            status: newStatus === 'active' ? 'active' : 'pending',
            is_active: newStatus === 'active'
          }
        });
      }
      
      console.log(`✅ ${adVariants.length} publicités créées pour la campagne "${campaign.title}"`);
    }

    // Si la campagne devient active, activer aussi toutes ses publicités
    if (newStatus === 'active') {
      await prisma.ad.updateMany({
        where: {
          campaign_id: parseInt(id),
          status: { not: 'rejected' }
        },
        data: {
          status: 'active',
          is_active: true
        }
      });

      // Créditer le portefeuille administrateur avec le budget complet comme revenus publicitaires
      try {
        const pool = require('../config/database');

        // Créditer le montant complet du budget comme revenus publicitaires
        const adRevenue = parseFloat(campaign.total_budget);

        // Créditer le portefeuille administrateur
        const [existingAdminWallet] = await pool.query('SELECT id, balance FROM admin_wallet LIMIT 1');
        if (existingAdminWallet.length === 0) {
          await pool.query('INSERT INTO admin_wallet (balance, currency) VALUES (?, "XAF")', [adRevenue]);
          console.log(`✅ Portefeuille admin créé avec ${adRevenue} FCFA (revenus pub campagne)`);
        } else {
          await pool.query('UPDATE admin_wallet SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [adRevenue, existingAdminWallet[0].id]);
          console.log(`✅ Portefeuille admin crédité de ${adRevenue} FCFA (revenus pub campagne)`);
        }

        // Enregistrer la transaction dans admin_wallet_transactions
        const referenceId = `AD_REVENUE_${id}_${Date.now()}`;
        await pool.query(`
          INSERT INTO admin_wallet_transactions
          (type, amount, seller_id, order_id, description, status, created_at)
          VALUES (?, ?, ?, ?, ?, 'success', NOW())
        `, [
          'revenu_pub',
          adRevenue,
          campaign.shop.seller_id, // Vendeur qui a payé pour la campagne
          null, // Pas de commande spécifique
          `Revenus publicitaires campagne "${campaign.title}" - Budget complet: ${campaign.total_budget} FCFA`,
          referenceId
        ]);

        console.log(`✅ Transaction revenus pub enregistrée: ${adRevenue} FCFA (budget complet) pour campagne "${campaign.title}"`);
      } catch (adminWalletError) {
        console.warn('⚠️ Erreur lors de la mise à jour du portefeuille administrateur:', adminWalletError.message);
      }
    }

    // Créer une notification pour le vendeur
    await prisma.notification.create({
      data: {
        user_id: campaign.shop.seller_id,
        message: `Votre campagne publicitaire "${campaign.title}" a été approuvée et est maintenant ${newStatus === 'active' ? 'active' : 'programmée'} !`,
        is_read: false
      }
    });

    // Créer une notification pour les autres admins
    const { createCampaignApprovedNotification } = require('../services/adminNotificationService');
    await createCampaignApprovedNotification({
      id: campaign.id,
      title: campaign.title,
      sellerName: campaign.shop.seller.full_name,
      shopName: campaign.shop.name,
      status: newStatus,
      adminName: user.full_name
    });

    // Envoyer notification WebSocket au vendeur
    const { notifySellerCampaignApproved, notifyAdminsCampaignApproved } = require('../services/websocketService');
    await notifySellerCampaignApproved(campaign.shop.seller_id, {
      campaignId: campaign.id,
      title: campaign.title,
      status: newStatus,
      startDate: campaign.start_date,
      endDate: campaign.end_date
    });
    
    // Envoyer notification WebSocket aux autres admins
    await notifyAdminsCampaignApproved({
      id: campaign.id,
      title: campaign.title,
      sellerName: campaign.shop.seller.full_name,
      shopName: campaign.shop.name,
      status: newStatus,
      adminName: user.full_name
    });

    res.json({
      message: 'Campagne approuvée avec succès',
      campaign: updatedCampaign
    });

  } catch (error) {
    console.error('Erreur lors de l\'approbation de la campagne:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Rejeter une campagne (Super Admin uniquement)
const rejectCampaign = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejection_reason } = req.body;
    const userId = req.user.id;

    // Vérifier que l'utilisateur est un superadmin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    // Vérifier le rôle en récupérant le rôle séparément
    const role = await prisma.role.findUnique({
      where: { id: user.role_id }
    });

    if (!role || role.name !== 'superadmin') {
      return res.status(403).json({ message: 'Accès refusé. Droits superadmin requis.' });
    }

    // Vérifier que la campagne existe et est en attente
    const campaign = await prisma.adCampaign.findUnique({
      where: { id: parseInt(id) },
      include: {
        shop: {
          include: {
            seller: true
          }
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    if (campaign.status !== 'pending') {
      return res.status(400).json({ message: 'La campagne n\'est pas en attente de validation' });
    }

    const refundAmount = parseFloat(campaign.paid_amount || campaign.total_budget);

    // Transaction pour rejeter la campagne et rembourser le vendeur
    const result = await prisma.$transaction(async (tx) => {
      // Rembourser le montant dans le wallet du vendeur
      if (campaign.payment_status === 'paid' && refundAmount > 0) {
        await tx.user.update({
          where: { id: campaign.shop.seller_id },
          data: {
            wallet_balance: { increment: refundAmount }
          }
        });
      }

      // Rejeter la campagne
      const updatedCampaign = await tx.adCampaign.update({
        where: { id: parseInt(id) },
        data: {
          status: 'rejected',
          payment_status: campaign.payment_status === 'paid' ? 'refunded' : 'unpaid',
          approved_by: userId,
          approved_at: new Date(),
          rejection_reason: rejection_reason || 'Campagne rejetée par l\'administrateur',
          last_status_change: new Date()
        }
      });

      // Créer une notification pour le vendeur
      await tx.notification.create({
        data: {
          user_id: campaign.shop.seller_id,
          message: `Votre campagne "${campaign.title}" a été rejetée. Raison : ${rejection_reason || 'Non spécifiée'}. ${campaign.payment_status === 'paid' ? `Montant remboursé : ${refundAmount} F CFA` : ''}`,
          is_read: false
        }
      });

      return updatedCampaign;
    });

    // Créer une notification pour les autres admins
    const { createCampaignRejectedNotification } = require('../services/adminNotificationService');
    await createCampaignRejectedNotification({
      id: campaign.id,
      title: campaign.title,
      sellerName: campaign.shop.seller.full_name,
      shopName: campaign.shop.name,
      reason: rejection_reason || 'Non spécifiée',
      refundAmount: campaign.payment_status === 'paid' ? refundAmount : 0,
      adminName: user.full_name
    });

    // Envoyer notification WebSocket au vendeur
    const { notifySellerCampaignRejected, notifyAdminsCampaignRejected } = require('../services/websocketService');
    await notifySellerCampaignRejected(campaign.shop.seller_id, {
      campaignId: campaign.id,
      title: campaign.title,
      reason: rejection_reason || 'Non spécifiée',
      refundAmount: campaign.payment_status === 'paid' ? refundAmount : 0
    });
    
    // Envoyer notification WebSocket aux autres admins
    await notifyAdminsCampaignRejected({
      id: campaign.id,
      title: campaign.title,
      sellerName: campaign.shop.seller.full_name,
      shopName: campaign.shop.name,
      reason: rejection_reason || 'Non spécifiée',
      refundAmount: campaign.payment_status === 'paid' ? refundAmount : 0,
      adminName: user.full_name
    });

    res.json({
      message: 'Campagne rejetée avec succès',
      campaign: result,
      refund: campaign.payment_status === 'paid' ? {
        amount: refundAmount,
        status: 'refunded'
      } : null
    });

  } catch (error) {
    console.error('Erreur lors du rejet de la campagne:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir les campagnes en attente de validation (Super Admin uniquement)
const getPendingCampaigns = async (req, res) => {
  try {
    const userId = req.user.id;

    // Vérifier que l'utilisateur est un superadmin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    // Vérifier le rôle en récupérant le rôle séparément
    const role = await prisma.role.findUnique({
      where: { id: user.role_id }
    });

    if (!role || role.name !== 'superadmin') {
      return res.status(403).json({ message: 'Accès refusé. Droits superadmin requis.' });
    }

    const campaigns = await prisma.adCampaign.findMany({
      where: { status: 'pending' },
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
        }
      },
      orderBy: { submitted_at: 'asc' }
    });

    console.log('Pending campaigns found:', campaigns.length);
    console.log('Sample campaign:', campaigns[0] ? {
      id: campaigns[0].id,
      title: campaigns[0].title,
      shop: campaigns[0].shop
    } : 'No campaigns');

    res.json({ campaigns });

  } catch (error) {
    console.error('Erreur lors de la récupération des campagnes en attente:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir toutes les campagnes pour admin (tous les statuts)
const getAllCampaignsForAdmin = async (req, res) => {
  try {
    const userId = req.user.id;

    // Vérifier que l'utilisateur est un superadmin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    // Vérifier le rôle en récupérant le rôle séparément
    const role = await prisma.role.findUnique({
      where: { id: user.role_id }
    });

    if (!role || role.name !== 'superadmin') {
      return res.status(403).json({ message: 'Accès refusé. Droits superadmin requis.' });
    }

    // Récupérer TOUTES les campagnes (tous les statuts) avec seller_id valide
    const campaigns = await prisma.adCampaign.findMany({
      include: {
        shop: {
          select: { 
            name: true,
            seller_id: true
          }
        },
        ads: {
          where: {
            placement: 'home'
          }
        }
      },
      where: {
        shop: {
          seller_id: {
            gt: 0 // Exclure les campagnes avec seller_id null ou 0
          }
        }
      },
      orderBy: [
        { status: 'asc' }, // Pending first, then others
        { submitted_at: 'desc' } // Most recent first
      ]
    });

    // Récupérer les informations des vendeurs séparément
    const sellerIds = [...new Set(campaigns.map(c => c.shop.seller_id).filter(id => id))];
    const sellers = await prisma.user.findMany({
      where: {
        id: { in: sellerIds }
      },
      select: {
        id: true,
        full_name: true,
        email: true
      }
    });

    // Créer un map des vendeurs pour un accès rapide
    const sellerMap = new Map(sellers.map(seller => [seller.id, seller]));

    // Enrichir les campagnes avec les informations des vendeurs
    const validCampaigns = campaigns.map(campaign => ({
      ...campaign,
      shop: {
        ...campaign.shop,
        seller: sellerMap.get(campaign.shop.seller_id) || null
      }
    })).filter(campaign => 
      campaign.shop && campaign.shop.seller && campaign.shop.seller.full_name
    );

    // Ajouter des statistiques pour chaque campagne
    const campaignsWithStats = await Promise.all(validCampaigns.map(async (campaign) => {
      // Calculer les statistiques des publicités
      const adStats = await prisma.ad.aggregate({
        where: { campaign_id: campaign.id },
        _count: { id: true }
      });

      const activeAdsCount = await prisma.ad.count({
        where: { 
          campaign_id: campaign.id,
          is_active: true 
        }
      });

      // Calculer la durée de la campagne
      const startDate = new Date(campaign.start_date);
      const endDate = new Date(campaign.end_date);
      const durationMs = endDate - startDate;
      const durationDays = Math.ceil(durationMs / (1000 * 60 * 60 * 24));

      // Déterminer le type d'action nécessaire
      let action_type = null;
      if (campaign.status === 'pending') {
        action_type = 'approve';
      } else if (campaign.status === 'approved' && activeAdsCount === 0) {
        action_type = 'activate_ads';
      }

      return {
        ...campaign,
        duration_days: durationDays,
        total_ads: adStats._count.id || 0,
        active_ads: activeAdsCount,
        action_type
      };
    }));

    res.json({ 
      campaigns: campaignsWithStats,
      total: campaignsWithStats.length,
      by_status: {
        draft: validCampaigns.filter(c => c.status === 'draft').length,
        pending: validCampaigns.filter(c => c.status === 'pending').length,
      approved: validCampaigns.filter(c => c.status === 'approved').length,
      active: validCampaigns.filter(c => c.status === 'active').length,
      paused: validCampaigns.filter(c => c.status === 'paused').length,
      completed: validCampaigns.filter(c => c.status === 'completed').length,
      rejected: validCampaigns.filter(c => c.status === 'rejected').length,
      expired: validCampaigns.filter(c => c.status === 'expired').length
      }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération de toutes les campagnes:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir les campagnes en attente de validation ET les campagnes approuvées qui ont besoin d'activation (Super Admin uniquement)
const getPendingAndApprovedCampaigns = async (req, res) => {
  try {
    const userId = req.user.id;

    // Vérifier que l'utilisateur est un superadmin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    // Vérifier le rôle en récupérant le rôle séparément
    const role = await prisma.role.findUnique({
      where: { id: user.role_id }
    });

    if (!role || role.name !== 'superadmin') {
      return res.status(403).json({ message: 'Accès refusé. Droits superadmin requis.' });
    }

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
          select: { name: true, seller: { select: { full_name: true, email: true } } }
        },
        ads: {
          where: {
            placement: 'home'
          }
        }
      },
      orderBy: { submitted_at: 'asc' }
    });

    // Ajouter une propriété pour identifier le type d'action nécessaire
    const formattedCampaigns = campaigns.map(campaign => ({
      ...campaign,
      action_type: campaign.status === 'pending' ? 'approve' : 'activate_ads'
    }));

    res.json({ campaigns: formattedCampaigns });

  } catch (error) {
    console.error('Erreur lors de la récupération des campagnes:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Activer les publicités d'une campagne
const activateCampaignAds = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Vérifier que l'utilisateur est un superadmin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    // Vérifier le rôle en récupérant le rôle séparément
    const role = await prisma.role.findUnique({
      where: { id: user.role_id }
    });

    if (!role || role.name !== 'superadmin') {
      return res.status(403).json({ message: 'Accès refusé. Droits superadmin requis.' });
    }

    // Vérifier que la campagne existe
    const campaign = await prisma.adCampaign.findUnique({
      where: { id: parseInt(id) },
      include: {
        shop: {
          include: {
            seller: true
          }
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Vérifier si des publicités existent déjà pour cette campagne
    let adsCount = await prisma.ad.count({
      where: {
        campaign_id: parseInt(id),
        status: { not: 'rejected' }
      }
    });

    // Si aucune publicité n'existe, en créer automatiquement
    if (adsCount === 0) {
      console.log(`📢 Création automatique de publicités pour la campagne #${id}`);
      
      const adVariants = [
        {
          title: `${campaign.title} - Offre Principale`,
          content: `Découvrez ${campaign.title} - Offres exceptionnelles!`
        },
        {
          title: `🎁 ${campaign.title}`,
          content: `Ne manquez pas ${campaign.title}!`
        },
        {
          title: `🔥 ${campaign.title} - Offre Limitée`,
          content: `Profitez de ${campaign.title} maintenant!`
        },
        {
          title: `⚡ ${campaign.title} - Flash Sale`,
          content: `Vente flash: ${campaign.title}!`
        },
        {
          title: `🎯 ${campaign.title} - Spécial`,
          content: `Offre spéciale: ${campaign.title}`
        }
      ];

      for (const variant of adVariants) {
        await prisma.ad.create({
          data: {
            campaign_id: parseInt(id),
            title: variant.title,
            content: variant.content,
            image: campaign.image || null,
            target_url: `http://localhost:5173/shop/${campaign.shop_id}`,
            placement: 'home',
            status: 'active',
            is_active: true
          }
        });
      }
      
      adsCount = adVariants.length;
      console.log(`✅ ${adsCount} publicités créées pour la campagne "${campaign.title}"`);
    }

    // Activer toutes les publicités de la campagne
    await prisma.ad.updateMany({
      where: {
        campaign_id: parseInt(id),
        status: { not: 'rejected' }
      },
      data: {
        status: 'active',
        is_active: true
      }
    });

    // Mettre à jour le statut de la campagne si elle est approuvée
    if (campaign.status === 'approved') {
      await prisma.adCampaign.update({
        where: { id: parseInt(id) },
        data: {
          status: 'active',
          last_status_change: new Date()
        }
      });
    }

    // Créer une notification pour les autres admins
    const { createCampaignAdsActivatedNotification } = require('../services/adminNotificationService');
    await createCampaignAdsActivatedNotification({
      id: campaign.id,
      title: campaign.title,
      sellerName: campaign.shop.seller.full_name,
      shopName: campaign.shop.name,
      adsCount: adsCount,
      adminName: user.full_name
    });
    
    // Envoyer notification WebSocket aux autres admins
    const { notifyAdminsCampaignAdsActivated } = require('../services/websocketService');
    await notifyAdminsCampaignAdsActivated({
      id: campaign.id,
      title: campaign.title,
      sellerName: campaign.shop.seller.full_name,
      shopName: campaign.shop.name,
      adsCount: adsCount,
      adminName: user.full_name
    });

    res.json({ success: true, message: 'Publicités activées avec succès', adsActivated: adsCount });

  } catch (error) {
    console.error('Erreur lors de l\'activation des publicités:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Supprimer une campagne (Admin uniquement)
const deleteCampaignAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Vérifier que l'utilisateur est un superadmin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    const role = await prisma.role.findUnique({
      where: { id: user.role_id }
    });

    if (!role || role.name !== 'superadmin') {
      return res.status(403).json({ message: 'Accès refusé. Droits superadmin requis.' });
    }

    // Vérifier que la campagne existe
    const campaign = await prisma.adCampaign.findUnique({
      where: { id: parseInt(id) },
      include: {
        shop: {
          include: {
            seller: true
          }
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Si la campagne a été payée, rembourser le vendeur
    if (campaign.payment_status === 'paid' && campaign.paid_amount > 0) {
      await prisma.user.update({
        where: { id: campaign.shop.seller_id },
        data: {
          wallet_balance: { increment: parseFloat(campaign.paid_amount) }
        }
      });

      // Créer une notification pour le vendeur
      await prisma.notification.create({
        data: {
          user_id: campaign.shop.seller_id,
          message: `Votre campagne "${campaign.title}" a été supprimée par un administrateur. Montant remboursé: ${campaign.paid_amount} F CFA`,
          is_read: false
        }
      });

      console.log(`💰 Vendeur remboursé: ${campaign.paid_amount} F CFA`);
    }

    // Supprimer d'abord les publicités associées
    await prisma.ad.deleteMany({
      where: { campaign_id: parseInt(id) }
    });

    // Puis supprimer la campagne
    await prisma.adCampaign.delete({
      where: { id: parseInt(id) }
    });

    console.log(`✅ Campagne #${id} "${campaign.title}" supprimée par admin ${user.full_name}`);

    res.json({ 
      success: true,
      message: 'Campagne supprimée avec succès',
      refunded: campaign.payment_status === 'paid' ? parseFloat(campaign.paid_amount) : 0
    });

  } catch (error) {
    console.error('Erreur lors de la suppression de la campagne:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Générer automatiquement les publicités manquantes pour toutes les campagnes actives
const generateMissingAds = async (req, res) => {
  try {
    const userId = req.user.id;

    // Vérifier que l'utilisateur est un superadmin
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    const role = await prisma.role.findUnique({
      where: { id: user.role_id }
    });

    if (!role || role.name !== 'superadmin') {
      return res.status(403).json({ message: 'Accès refusé. Droits superadmin requis.' });
    }

    // Récupérer toutes les campagnes actives ou approuvées
    const campaigns = await prisma.adCampaign.findMany({
      where: {
        status: {
          in: ['active', 'approved']
        }
      }
    });

    console.log(`🔍 ${campaigns.length} campagne(s) active(s)/approuvée(s) trouvée(s)`);

    let totalAdsCreated = 0;
    const campaignsUpdated = [];

    for (const campaign of campaigns) {
      // Vérifier si des publicités existent déjà
      const existingAdsCount = await prisma.ad.count({
        where: { campaign_id: campaign.id }
      });

      if (existingAdsCount === 0) {
        console.log(`📢 Création de publicités pour "${campaign.title}" (ID: ${campaign.id})`);
        
        const adVariants = [
          {
            title: `${campaign.title} - Offre Principale`,
            content: `Découvrez ${campaign.title} - Offres exceptionnelles!`
          },
          {
            title: `🎁 ${campaign.title}`,
            content: `Ne manquez pas ${campaign.title}!`
          },
          {
            title: `🔥 ${campaign.title} - Offre Limitée`,
            content: `Profitez de ${campaign.title} maintenant!`
          },
          {
            title: `⚡ ${campaign.title} - Flash Sale`,
            content: `Vente flash: ${campaign.title}!`
          },
          {
            title: `🎯 ${campaign.title} - Spécial`,
            content: `Offre spéciale: ${campaign.title}`
          }
        ];

        for (const variant of adVariants) {
          await prisma.ad.create({
            data: {
              campaign_id: campaign.id,
              title: variant.title,
              content: variant.content,
              image: campaign.image || null,
              target_url: `http://localhost:5173/shop/${campaign.shop_id}`,
              placement: 'home',
              status: campaign.status === 'active' ? 'active' : 'pending',
              is_active: campaign.status === 'active'
            }
          });
          totalAdsCreated++;
        }

        campaignsUpdated.push({
          id: campaign.id,
          title: campaign.title,
          adsCreated: adVariants.length
        });

        console.log(`✅ ${adVariants.length} publicités créées pour "${campaign.title}"`);
      } else {
        console.log(`ℹ️ "${campaign.title}" a déjà ${existingAdsCount} publicité(s)`);
      }
    }

    res.json({
      success: true,
      message: `Génération terminée`,
      totalAdsCreated,
      campaignsUpdated,
      campaignsChecked: campaigns.length
    });

  } catch (error) {
    console.error('Erreur lors de la génération des publicités:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Enregistrer un clic publicitaire avec déduction du budget
const trackClick = async (req, res) => {
  try {
    const { campaign_id, ad_id, user_id, ip_address, user_agent, placement } = req.body;

    // Vérifier que la campagne et l'ad existent et sont actifs
    const ad = await prisma.ad.findFirst({
      where: {
        id: parseInt(ad_id),
        campaign_id: parseInt(campaign_id),
        campaign: {
          status: 'active',
          start_date: { lte: new Date() },
          end_date: { gte: new Date() }
        },
        is_active: true
      },
      include: {
        campaign: true
      }
    });

    if (!ad) {
      return res.status(404).json({ message: 'Publicité non trouvée ou inactive' });
    }

    // Vérifier le budget disponible
    const campaign = ad.campaign;
    const cost = ad.cost_per_click || ad.campaign.total_budget * 0.01; // 1% du budget total par défaut

    if (campaign.spent_budget + cost > campaign.total_budget) {
      return res.status(400).json({ message: 'Budget insuffisant' });
    }

    // Anti-fraud: Vérifier les clics récents depuis cette IP
    const recentClicks = await prisma.adClick.count({
      where: {
        ip_address,
        campaign_id: parseInt(campaign_id),
        created_at: {
          gte: new Date(Date.now() - 5 * 60 * 1000) // 5 minutes
        }
      }
    });

    const isSuspicious = recentClicks >= 3;
    const fraudReason = isSuspicious ? 'Trop de clics depuis cette IP dans les 5 dernières minutes' : null;

    // Créer le clic
    const click = await prisma.adClick.create({
      data: {
        campaign_id: parseInt(campaign_id),
        ad_id: parseInt(ad_id),
        user_id: user_id ? parseInt(user_id) : null,
        ip_address,
        user_agent,
        placement: placement || ad.placement || 'home',
        cost,
        is_suspicious: isSuspicious,
        fraud_reason: fraudReason
      }
    });

    // Déduire le budget si ce n'est pas suspect
    if (!isSuspicious) {
      await prisma.adCampaign.update({
        where: { id: parseInt(campaign_id) },
        data: {
          spent_budget: { increment: cost }
        }
      });

      // Vérifier si le budget est épuisé
      const updatedCampaign = await prisma.adCampaign.findUnique({
        where: { id: parseInt(campaign_id) }
      });

      if (updatedCampaign.spent_budget >= updatedCampaign.total_budget) {
        await prisma.adCampaign.update({
          where: { id: parseInt(campaign_id) },
          data: {
            status: 'expired',
            last_status_change: new Date()
          }
        });
      }
    }

    res.json({
      message: 'Clic enregistré',
      click,
      cost_deducted: isSuspicious ? 0 : cost,
      is_suspicious
    });

  } catch (error) {
    console.error('Erreur lors de l\'enregistrement du clic:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir les statistiques d'une campagne
const getCampaignStats = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const campaign = await prisma.adCampaign.findFirst({
      where: {
        id: parseInt(id),
        shop: { seller_id: userId }
      },
      include: {
        ads: {
          include: {
            impressions: {
              select: { id: true, created_at: true }
            },
            clicks: {
              select: { id: true, cost: true, created_at: true, is_suspicious: true }
            }
          }
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    // Calculer les statistiques
    const stats = {
      totalImpressions: 0,
      totalClicks: 0,
      totalSpent: 0,
      suspiciousClicks: 0,
      ctr: 0,
      dailyStats: []
    };

    campaign.ads.forEach(ad => {
      stats.totalImpressions += ad.impressions.length;
      stats.totalClicks += ad.clicks.length;
      stats.suspiciousClicks += ad.clicks.filter(c => c.is_suspicious).length;
      stats.totalSpent += ad.clicks.reduce((sum, c) => sum + parseFloat(c.cost), 0);
    });

    stats.ctr = stats.totalImpressions > 0 ? ((stats.totalClicks / stats.totalImpressions) * 100) : 0;

    res.json({ stats });

  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Servir une publicité pour affichage
const serveAd = async (req, res) => {
  try {
    console.log('ServeAd called with query:', req.query);
    const { placement, user_id, categories, location, age } = req.query;

    if (!placement) {
      return res.status(400).json({ message: 'Placement requis' });
    }

    const userContext = {
      userId: user_id ? parseInt(user_id) : null,
      categories: categories ? categories.split(',') : [],
      location,
      age: age ? parseInt(age) : null,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent')
    };

    const ad = await selectAd(placement, userContext);

    if (!ad) {
      return res.json({ ad: null, message: 'Aucune publicité disponible' });
    }

    // Enregistrer l'impression automatiquement
    try {
      await prisma.adImpression.create({
        data: {
          campaign_id: ad.campaign_id,
          ad_id: ad.id,
          user_id: userContext.userId,
          ip_address: userContext.ip,
          user_agent: userContext.userAgent,
          placement: ad.placement || 'home'
        }
      });
    } catch (impressionError) {
      console.error('Erreur lors de l\'enregistrement de l\'impression:', impressionError);
      // Ne pas bloquer l'affichage de la pub si l'impression échoue
    }

    res.json({
      ad: {
        id: ad.id,
        campaign_id: ad.campaign_id,
        title: ad.title,
        content: ad.content,
        image: ad.image,
        target_url: ad.target_url,
        placement: ad.placement
      }
    });

  } catch (error) {
    console.error('Erreur lors du service de publicité:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Servir plusieurs publicités
const serveAds = async (req, res) => {
  try {
    const { placement, user_id, limit = 3 } = req.query;

    if (!placement) {
      return res.status(400).json({ message: 'Placement requis' });
    }

    const userContext = {
      userId: user_id ? parseInt(user_id) : null,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent')
    };

    const ads = await getAdsForUser(userContext.userId, placement, parseInt(limit));

    // Enregistrer les impressions pour toutes les pubs
    for (const ad of ads) {
      try {
        await prisma.adImpression.create({
          data: {
            campaign_id: ad.campaign_id,
            ad_id: ad.id,
            user_id: userContext.userId,
            ip_address: userContext.ip,
            user_agent: userContext.userAgent,
            placement: ad.placement || 'home'
          }
        });
      } catch (impressionError) {
        console.error('Erreur lors de l\'enregistrement de l\'impression:', impressionError);
      }
    }

    const formattedAds = ads.map(ad => ({
      id: ad.id,
      campaign_id: ad.campaign_id,
      title: ad.title,
      content: ad.content,
      image: ad.image,
      target_url: ad.target_url,
      placement: ad.placement
    }));

    res.json({ ads: formattedAds });

  } catch (error) {
    console.error('Erreur lors du service des publicités:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Payer pour une campagne publicitaire
const payForCampaign = async (req, res) => {
  try {
    const pool = require('../config/database');
    const { id } = req.params;
    const userId = req.user.id;

    // Vérifier que la campagne appartient à l'utilisateur
    const campaign = await prisma.adCampaign.findFirst({
      where: {
        id: parseInt(id),
        shop: {
          seller_id: userId
        }
      },
      include: {
        shop: {
          include: {
            seller: true
          }
        }
      }
    });

    if (!campaign) {
      return res.status(404).json({ message: 'Campagne non trouvée' });
    }

    if (campaign.status !== 'draft') {
      return res.status(400).json({ message: 'La campagne n\'est pas en état de brouillon' });
    }

    if (campaign.payment_status === 'paid') {
      return res.status(400).json({ message: 'Cette campagne a déjà été payée' });
    }

    const paymentAmount = parseFloat(campaign.total_budget);

    // Vérifier le solde du wallet
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    const walletBalance = parseFloat(user.wallet_balance || 0);

    if (walletBalance < paymentAmount) {
      return res.status(400).json({
        message: 'Solde insuffisant dans le portefeuille',
        required: paymentAmount,
        available: walletBalance,
        shortage: paymentAmount - walletBalance
      });
    }

    // Déduire du wallet et mettre à jour la campagne en une seule transaction
    const result = await prisma.$transaction(async (tx) => {
      // Déduire du wallet du vendeur
      await tx.user.update({
        where: { id: userId },
        data: {
          wallet_balance: { decrement: paymentAmount }
        }
      });

      // Mettre à jour la table wallet_balances pour cohérence
      const [existingWallet] = await pool.query('SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?', [userId]);
      if (existingWallet.length > 0) {
        const currentBalance = parseFloat(existingWallet[0].balance || 0);
        const newBalance = currentBalance - paymentAmount;
        await pool.query('UPDATE wallet_balances SET balance = ?, available_balance = available_balance - ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?', [newBalance, paymentAmount, userId]);
      } else {
        // Si aucun wallet n'existe, créer avec le solde restant
        const remainingBalance = walletBalance - paymentAmount;
        await pool.query('INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency) VALUES (?, ?, ?, 0, "XAF")', [userId, remainingBalance, remainingBalance]);
      }

      // Créditer le montant complet du budget comme revenus publicitaires
      const adRevenue = parseFloat(campaign.total_budget);

      // Créditer immédiatement le portefeuille administrateur avec les revenus pub
      try {
        // Vérifier si le portefeuille admin existe
        const [existingAdminWallet] = await pool.query('SELECT id, balance FROM admin_wallet LIMIT 1');
        if (existingAdminWallet.length === 0) {
          await pool.query('INSERT INTO admin_wallet (balance, currency) VALUES (?, "XAF")', [adRevenue]);
          console.log(`✅ Portefeuille admin créé avec ${adRevenue} FCFA (revenus pub campagne)`);
        } else {
          await pool.query('UPDATE admin_wallet SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [adRevenue, existingAdminWallet[0].id]);
          console.log(`✅ Portefeuille admin crédité de ${adRevenue} FCFA (revenus pub campagne)`);
        }

        // Enregistrer la transaction dans admin_wallet_transactions
        const referenceId = `AD_REVENUE_${id}_${Date.now()}`;
        await pool.query(`
          INSERT INTO admin_wallet_transactions
          (type, amount, seller_id, order_id, description, status, created_at)
          VALUES (?, ?, ?, ?, ?, 'success', NOW())
        `, [
          'revenu_pub',
          adRevenue,
          userId, // Vendeur qui a payé pour la campagne
          null, // Pas de commande spécifique
          `Revenus publicitaires campagne "${campaign.title}" - Budget complet: ${campaign.total_budget} FCFA`,
          referenceId
        ]);

        console.log(`✅ Transaction revenus pub enregistrée: ${adRevenue} FCFA (budget complet) pour campagne "${campaign.title}"`);
      } catch (adminWalletError) {
        console.warn('⚠️ Erreur lors de la mise à jour du portefeuille administrateur:', adminWalletError.message);
      }

      // Mettre à jour la campagne
      const updatedCampaign = await tx.adCampaign.update({
        where: { id: parseInt(id) },
        data: {
          status: 'pending',
          payment_status: 'paid',
          payment_method: 'wallet',
          paid_amount: paymentAmount,
          paid_at: new Date(),
          submitted_at: new Date()
        }
      });

      // Créer une notification pour tous les admins
      const adminRole = await tx.role.findUnique({
        where: { name: 'superadmin' }
      });

      if (adminRole) {
        const admins = await tx.user.findMany({
          where: { role_id: adminRole.id }
        });

        for (const admin of admins) {
          await tx.notification.create({
            data: {
              user_id: admin.id,
              message: `Nouvelle campagne publicitaire en attente : "${campaign.title}" par ${user.full_name} - ${paymentAmount} F CFA (Revenus: ${adRevenue} F CFA)`,
              is_read: false
            }
          });
        }
      }

      return updatedCampaign;
    });

    // Envoyer notification WebSocket aux admins
    const { notifyAdminsNewCampaign } = require('../services/websocketService');
    await notifyAdminsNewCampaign({
      id: campaign.id,
      title: campaign.title,
      sellerName: user.full_name,
      shopName: campaign.shop.name,
      budget: paymentAmount,
      timestamp: new Date().toISOString()
    });

    res.json({
      message: 'Paiement réussi. Campagne soumise pour validation.',
      campaign: result,
      payment: {
        amount: paymentAmount,
        method: 'wallet',
        new_balance: walletBalance - paymentAmount
      }
    });

  } catch (error) {
    console.error('Erreur lors du paiement de la campagne:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Upload d'image pour les campagnes publicitaires
const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Aucun fichier fourni' });
    }

    // Construire l'URL de l'image
    const imageUrl = `http://localhost:4000/uploads/campaigns/${req.file.filename}`;

    res.json({
      message: 'Image uploadée avec succès',
      image_url: imageUrl,
      filename: req.file.filename
    });

  } catch (error) {
    console.error('Erreur lors de l\'upload d\'image:', error);
    res.status(500).json({ message: 'Erreur du serveur lors de l\'upload' });
  }
};

module.exports = {
  getUserShops,
  getUserProducts,
  createCampaign,
  getCampaigns,
  getCampaign,
  updateCampaign,
  deleteCampaign,
  deleteCampaignAdmin,
  updateCampaignStatus,
  payForCampaign,
  approveCampaign,
  rejectCampaign,
  getPendingCampaigns,
  getPendingAndApprovedCampaigns,
  getAllCampaignsForAdmin,
  activateCampaignAds,
  generateMissingAds,
  createAd,
  getAds,
  updateAd,
  deleteAd,
  trackClick,
  getCampaignStats,
  serveAd,
  serveAds,
  uploadImage
};