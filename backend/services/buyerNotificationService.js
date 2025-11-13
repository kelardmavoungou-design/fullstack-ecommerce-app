const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Service de gestion des notifications pour les acheteurs
 */

/**
 * Créer une notification pour un acheteur
 * @param {number} buyerId - ID de l'acheteur
 * @param {string} title - Titre de la notification
 * @param {string} message - Message de la notification
 * @param {string} type - Type de notification
 * @returns {Promise<Object>} - Résultat de la création
 */
const createBuyerNotification = async (buyerId, title, message, type = 'system') => {
  try {
    console.log(`📱 Création d'une notification pour l'acheteur ${buyerId}:`, { title, type });

    const notification = await prisma.notification.create({
      data: {
        user_id: buyerId,
        message: JSON.stringify({
          title,
          message,
          type,
          date: new Date().toISOString()
        }),
        is_read: false,
        created_at: new Date()
      }
    });

    console.log(`✅ Notification créée avec succès: ID ${notification.id}`);
    return {
      success: true,
      notification: {
        id: notification.id.toString(),
        title,
        message,
        type,
        date: notification.created_at.toISOString(),
        read: notification.is_read
      }
    };
  } catch (error) {
    console.error('❌ Erreur lors de la création de la notification acheteur:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Créer une notification de commande livrée
 * @param {number} buyerId - ID de l'acheteur
 * @param {number} orderId - ID de la commande
 * @param {string} shopName - Nom de la boutique
 * @returns {Promise<Object>} - Résultat de la création
 */
const createOrderDeliveredNotification = async (buyerId, orderId, shopName) => {
  const title = 'Commande livrée avec succès';
  const message = `Votre commande #${orderId} de ${shopName} a été livrée à votre adresse. Merci pour votre achat !`;
  
  return await createBuyerNotification(buyerId, title, message, 'order_delivered');
};

/**
 * Créer une notification de commande expédiée
 * @param {number} buyerId - ID de l'acheteur
 * @param {number} orderId - ID de la commande
 * @param {string} shopName - Nom de la boutique
 * @returns {Promise<Object>} - Résultat de la création
 */
const createOrderShippedNotification = async (buyerId, orderId, shopName) => {
  const title = 'Commande en cours de livraison';
  const message = `Votre commande #${orderId} de ${shopName} est en cours de livraison. Suivez votre colis en temps réel.`;
  
  return await createBuyerNotification(buyerId, title, message, 'order_shipped');
};

/**
 * Créer une notification de modification de profil
 * @param {number} buyerId - ID de l'acheteur
 * @param {string} field - Champ modifié (nom, email, etc.)
 * @returns {Promise<Object>} - Résultat de la création
 */
const createProfileUpdateNotification = async (buyerId, field) => {
  const title = 'Profil mis à jour';
  const message = `Votre ${field} a été modifié avec succès.`;
  
  return await createBuyerNotification(buyerId, title, message, 'profile_update');
};

/**
 * Créer une notification de changement d'email
 * @param {number} buyerId - ID de l'acheteur
 * @returns {Promise<Object>} - Résultat de la création
 */
const createEmailChangeNotification = async (buyerId) => {
  const title = 'Email modifié';
  const message = 'Votre adresse email a été mise à jour. Vérifiez votre nouvelle adresse.';
  
  return await createBuyerNotification(buyerId, title, message, 'email_change');
};

/**
 * Créer une notification de changement de mot de passe
 * @param {number} buyerId - ID de l'acheteur
 * @returns {Promise<Object>} - Résultat de la création
 */
const createPasswordChangeNotification = async (buyerId) => {
  const title = 'Mot de passe changé';
  const message = 'Votre mot de passe a été modifié avec succès pour des raisons de sécurité.';
  
  return await createBuyerNotification(buyerId, title, message, 'password_change');
};

/**
 * Créer une notification de changement de photo de profil
 * @param {number} buyerId - ID de l'acheteur
 * @returns {Promise<Object>} - Résultat de la création
 */
const createAvatarChangeNotification = async (buyerId) => {
  const title = 'Photo de profil mise à jour';
  const message = 'Votre photo de profil a été modifiée avec succès.';
  
  return await createBuyerNotification(buyerId, title, message, 'avatar_change');
};

/**
 * Créer une notification de changement de numéro de téléphone
 * @param {number} buyerId - ID de l'acheteur
 * @returns {Promise<Object>} - Résultat de la création
 */
const createPhoneChangeNotification = async (buyerId) => {
  const title = 'Numéro de téléphone modifié';
  const message = 'Votre numéro de téléphone a été mis à jour. Vérifiez votre nouveau numéro.';
  
  return await createBuyerNotification(buyerId, title, message, 'phone_change');
};

/**
 * Récupérer les notifications d'un acheteur
 * @param {number} buyerId - ID de l'acheteur
 * @param {number} limit - Nombre maximum de notifications à récupérer
 * @returns {Promise<Object>} - Liste des notifications
 */
const getBuyerNotifications = async (buyerId, limit = 50) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: {
        user_id: buyerId
      },
      orderBy: {
        created_at: 'desc'
      },
      take: limit
    });

    const formattedNotifications = notifications.map(notification => {
      let parsedMessage;
      try {
        parsedMessage = JSON.parse(notification.message);
      } catch (error) {
        // Fallback pour les anciennes notifications
        parsedMessage = {
          title: 'Notification',
          message: notification.message,
          type: 'system',
          date: notification.created_at.toISOString()
        };
      }

      return {
        id: notification.id.toString(),
        title: parsedMessage.title || 'Notification',
        message: parsedMessage.message || notification.message,
        type: parsedMessage.type || 'system',
        date: parsedMessage.date || notification.created_at.toISOString(),
        read: notification.is_read || false,
        created_at: notification.created_at.toISOString(),
        updated_at: notification.created_at.toISOString()
      };
    });

    return {
      success: true,
      notifications: formattedNotifications
    };
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des notifications acheteur:', error);
    return {
      success: false,
      error: error.message,
      notifications: []
    };
  }
};

/**
 * Marquer une notification comme lue
 * @param {number} notificationId - ID de la notification
 * @param {number} buyerId - ID de l'acheteur (pour vérification)
 * @returns {Promise<Object>} - Résultat de la mise à jour
 */
const markNotificationAsRead = async (notificationId, buyerId) => {
  try {
    const notification = await prisma.notification.updateMany({
      where: {
        id: parseInt(notificationId),
        user_id: buyerId
      },
      data: {
        is_read: true
      }
    });

    if (notification.count > 0) {
      console.log(`✅ Notification ${notificationId} marquée comme lue pour l'acheteur ${buyerId}`);
      return { success: true };
    } else {
      console.warn(`⚠️ Notification ${notificationId} non trouvée pour l'acheteur ${buyerId}`);
      return { success: false, error: 'Notification non trouvée' };
    }
  } catch (error) {
    console.error('❌ Erreur lors de la mise à jour de la notification:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Supprimer une notification pour un acheteur
 * @param {number} notificationId - ID de la notification
 * @param {number} buyerId - ID de l'acheteur (pour vérification)
 * @returns {Promise<Object>} - Résultat de la suppression
 */
const deleteBuyerNotification = async (notificationId, buyerId) => {
  try {
    const result = await prisma.notification.deleteMany({
      where: {
        id: parseInt(notificationId),
        user_id: buyerId
      }
    });

    if (result.count > 0) {
      console.log(`🗑️ Notification ${notificationId} supprimée pour l'acheteur ${buyerId}`);
      return { success: true };
    } else {
      console.warn(`⚠️ Notification ${notificationId} non trouvée pour l'acheteur ${buyerId}`);
      return { success: false, error: 'Notification non trouvée' };
    }
  } catch (error) {
    console.error('❌ Erreur lors de la suppression de la notification:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Supprimer toutes les notifications d'un acheteur
 * @param {number} buyerId - ID de l'acheteur
 * @returns {Promise<Object>} - Résultat de la suppression
 */
const deleteAllBuyerNotifications = async (buyerId) => {
  try {
    const result = await prisma.notification.deleteMany({
      where: {
        user_id: buyerId
      }
    });

    console.log(`🗑️ ${result.count} notifications supprimées pour l'acheteur ${buyerId}`);
    return { success: true, count: result.count };
  } catch (error) {
    console.error('❌ Erreur lors de la suppression des notifications:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  createBuyerNotification,
  createOrderDeliveredNotification,
  createOrderShippedNotification,
  createProfileUpdateNotification,
  createEmailChangeNotification,
  createPasswordChangeNotification,
  createAvatarChangeNotification,
  createPhoneChangeNotification,
  getBuyerNotifications,
  markNotificationAsRead,
  deleteBuyerNotification,
  deleteAllBuyerNotifications
};
