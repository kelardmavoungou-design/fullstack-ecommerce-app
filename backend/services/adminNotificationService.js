const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Service de gestion des notifications pour les administrateurs
 */

/**
 * Créer une notification pour tous les administrateurs
 * @param {string} type - Type de notification (new_order, new_shop, new_user, new_campaign, new_dispute)
 * @param {Object} data - Données de la notification
 * @returns {Promise<Array>} - Liste des notifications créées
 */
const createAdminNotification = async (type, data) => {
  try {
    console.log(`📱 Création de notifications admin de type: ${type}`);

    // Récupérer tous les administrateurs (role_id = 1 pour superadmin)
    const admins = await prisma.$queryRaw`
      SELECT id FROM users WHERE role_id = 1
    `;

    if (admins.length === 0) {
      console.log('⚠️ Aucun administrateur trouvé');
      return [];
    }

    const notifications = [];

    // Créer une notification pour chaque admin
    for (const admin of admins) {
      const message = JSON.stringify({
        type,
        ...data,
        date: new Date().toISOString()
      });

      const notification = await prisma.notification.create({
        data: {
          user_id: admin.id,
          message: message,
          is_read: false,
          created_at: new Date()
        }
      });

      notifications.push(notification);
    }

    console.log(`✅ ${notifications.length} notification(s) créée(s) pour les administrateurs`);
    return notifications;
  } catch (error) {
    console.error('❌ Erreur lors de la création des notifications admin:', error);
    return [];
  }
};

/**
 * Récupérer les notifications d'un administrateur
 * @param {number} adminId - ID de l'administrateur
 * @param {Object} options - Options de filtrage
 * @returns {Promise<Object>} - Notifications et compteur
 */
const getAdminNotifications = async (adminId, options = {}) => {
  try {
    const {
      limit = 50,
      offset = 0,
      unreadOnly = false,
      type = null
    } = options;

    let whereCondition = { user_id: adminId };

    if (unreadOnly) {
      whereCondition.is_read = false;
    }

    // Récupérer les notifications
    const notifications = await prisma.notification.findMany({
      where: whereCondition,
      orderBy: {
        created_at: 'desc'
      },
      take: limit,
      skip: offset
    });

    // Parser les messages JSON et filtrer par type si nécessaire
    let parsedNotifications = notifications.map(notif => {
      try {
        // Try to parse as JSON first
        const messageData = JSON.parse(notif.message);
        return {
          id: notif.id.toString(),
          userId: notif.user_id,
          type: messageData.type,
          data: messageData,
          isRead: notif.is_read,
          createdAt: notif.created_at
        };
      } catch (error) {
        // If parsing fails, it might be an old format notification with plain string message
        console.warn(`⚠️ Could not parse notification #${notif.id} as JSON, skipping...`);
        return null;
      }
    }).filter(notif => notif !== null);

    // Filtrer par type si spécifié
    if (type) {
      parsedNotifications = parsedNotifications.filter(notif => notif.type === type);
    }

    // Compter les notifications non lues
    const unreadCount = await prisma.notification.count({
      where: {
        user_id: adminId,
        is_read: false
      }
    });

    return {
      notifications: parsedNotifications,
      unreadCount,
      total: parsedNotifications.length
    };
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des notifications admin:', error);
    throw error;
  }
};

/**
 * Marquer une notification comme lue
 * @param {number} notificationId - ID de la notification
 * @param {number} adminId - ID de l'administrateur (pour vérification)
 * @returns {Promise<boolean>} - Succès de l'opération
 */
const markNotificationAsRead = async (notificationId, adminId) => {
  try {
    await prisma.notification.updateMany({
      where: {
        id: parseInt(notificationId),
        user_id: adminId
      },
      data: {
        is_read: true
      }
    });

    console.log(`✅ Notification #${notificationId} marquée comme lue`);
    return true;
  } catch (error) {
    console.error('❌ Erreur lors du marquage de la notification:', error);
    return false;
  }
};

/**
 * Marquer toutes les notifications d'un admin comme lues
 * @param {number} adminId - ID de l'administrateur
 * @returns {Promise<number>} - Nombre de notifications mises à jour
 */
const markAllNotificationsAsRead = async (adminId) => {
  try {
    const result = await prisma.notification.updateMany({
      where: {
        user_id: adminId,
        is_read: false
      },
      data: {
        is_read: true
      }
    });

    console.log(`✅ ${result.count} notification(s) marquée(s) comme lues pour l'admin #${adminId}`);
    return result.count;
  } catch (error) {
    console.error('❌ Erreur lors du marquage de toutes les notifications:', error);
    return 0;
  }
};

/**
 * Supprimer les anciennes notifications (plus de 30 jours)
 * @returns {Promise<number>} - Nombre de notifications supprimées
 */
const cleanOldNotifications = async () => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await prisma.notification.deleteMany({
      where: {
        created_at: {
          lt: thirtyDaysAgo
        },
        is_read: true // Supprimer uniquement les notifications lues
      }
    });

    console.log(`🗑️ ${result.count} anciennes notifications supprimées`);
    return result.count;
  } catch (error) {
    console.error('❌ Erreur lors du nettoyage des notifications:', error);
    return 0;
  }
};

/**
 * Nettoyer les notifications avec des données JSON invalides
 * @returns {Promise<number>} - Nombre de notifications supprimées
 */
const cleanInvalidNotifications = async () => {
  try {
    console.log('🧹 Démarrage du nettoyage des notifications invalides...');
    
    // Récupérer toutes les notifications
    const allNotifications = await prisma.notification.findMany();
    const invalidIds = [];
    
    // Identifier les notifications avec JSON invalide
    for (const notif of allNotifications) {
      try {
        JSON.parse(notif.message);
      } catch (error) {
        invalidIds.push(notif.id);
        console.log(`⚠️ Notification #${notif.id} identifiée comme invalide`);
      }
    }
    
    if (invalidIds.length === 0) {
      console.log('✅ Aucune notification invalide trouvée');
      return 0;
    }
    
    // Supprimer les notifications invalides
    const result = await prisma.notification.deleteMany({
      where: {
        id: {
          in: invalidIds
        }
      }
    });
    
    console.log(`✅ ${result.count} notification(s) invalide(s) supprimée(s)`);
    return result.count;
  } catch (error) {
    console.error('❌ Erreur lors du nettoyage des notifications invalides:', error);
    return 0;
  }
};

/**
 * Fonctions de création de notifications spécifiques par type
 */

const createNewOrderNotification = async (orderData) => {
  return await createAdminNotification('new_order', {
    orderId: orderData.orderId,
    buyerName: orderData.buyerName,
    shopName: orderData.shopName,
    subtotal: orderData.subtotal,
    deliveryCommission: orderData.deliveryCommission,
    total: orderData.total,
    paymentMethod: orderData.paymentMethod,
    timestamp: orderData.timestamp || new Date().toISOString()
  });
};

const createNewShopNotification = async (shopData) => {
  return await createAdminNotification('new_shop', {
    shopId: shopData.id,
    shopName: shopData.name,
    sellerName: shopData.sellerName,
    description: shopData.description,
    category: shopData.category,
    timestamp: new Date().toISOString()
  });
};

const createNewUserNotification = async (userData) => {
  return await createAdminNotification('new_user', {
    userId: userData.id,
    userName: userData.name,
    userEmail: userData.email,
    userRole: userData.role,
    timestamp: new Date().toISOString()
  });
};

const createNewCampaignNotification = async (campaignData) => {
  return await createAdminNotification('new_campaign', {
    campaignId: campaignData.id,
    title: campaignData.title,
    sellerName: campaignData.sellerName,
    shopName: campaignData.shopName,
    budget: campaignData.budget,
    timestamp: new Date().toISOString()
  });
};

const createCampaignApprovedNotification = async (campaignData) => {
  return await createAdminNotification('campaign_approved', {
    campaignId: campaignData.id,
    title: campaignData.title,
    sellerName: campaignData.sellerName,
    shopName: campaignData.shopName,
    status: campaignData.status,
    adminName: campaignData.adminName,
    timestamp: new Date().toISOString()
  });
};

const createCampaignRejectedNotification = async (campaignData) => {
  return await createAdminNotification('campaign_rejected', {
    campaignId: campaignData.id,
    title: campaignData.title,
    sellerName: campaignData.sellerName,
    shopName: campaignData.shopName,
    reason: campaignData.reason,
    refundAmount: campaignData.refundAmount,
    adminName: campaignData.adminName,
    timestamp: new Date().toISOString()
  });
};

const createCampaignAdsActivatedNotification = async (campaignData) => {
  return await createAdminNotification('campaign_ads_activated', {
    campaignId: campaignData.id,
    title: campaignData.title,
    sellerName: campaignData.sellerName,
    shopName: campaignData.shopName,
    adsCount: campaignData.adsCount,
    adminName: campaignData.adminName,
    timestamp: new Date().toISOString()
  });
};

const createNewDisputeNotification = async (disputeData) => {
  return await createAdminNotification('new_dispute', {
    disputeId: disputeData.id,
    title: disputeData.title,
    userName: disputeData.userName,
    disputeType: disputeData.type,
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  createAdminNotification,
  getAdminNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  cleanOldNotifications,
  cleanInvalidNotifications,
  // Fonctions spécifiques
  createNewOrderNotification,
  createNewShopNotification,
  createNewUserNotification,
  createNewCampaignNotification,
  createCampaignApprovedNotification,
  createCampaignRejectedNotification,
  createCampaignAdsActivatedNotification,
  createNewDisputeNotification
};

