const {
  getAdminNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} = require('../services/adminNotificationService');

/**
 * Récupérer les notifications de l'administrateur
 */
const getNotifications = async (req, res) => {
  try {
    const adminId = req.user.id;
    const {
      limit = 50,
      offset = 0,
      unreadOnly = false,
      type = null
    } = req.query;

    console.log(`📱 Récupération des notifications pour l'admin #${adminId}`);

    const result = await getAdminNotifications(adminId, {
      limit: parseInt(limit),
      offset: parseInt(offset),
      unreadOnly: unreadOnly === 'true',
      type: type
    });

    res.status(200).json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notifications'
    });
  }
};

/**
 * Marquer une notification comme lue
 */
const markAsRead = async (req, res) => {
  try {
    const adminId = req.user.id;
    const { id } = req.params;

    console.log(`✅ Marquage de la notification #${id} comme lue pour l'admin #${adminId}`);

    const success = await markNotificationAsRead(id, adminId);

    if (success) {
      res.status(200).json({
        success: true,
        message: 'Notification marquée comme lue'
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Notification non trouvée'
      });
    }
  } catch (error) {
    console.error('❌ Erreur lors du marquage de la notification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage de la notification'
    });
  }
};

/**
 * Marquer toutes les notifications comme lues
 */
const markAllAsRead = async (req, res) => {
  try {
    const adminId = req.user.id;

    console.log(`✅ Marquage de toutes les notifications comme lues pour l'admin #${adminId}`);

    const count = await markAllNotificationsAsRead(adminId);

    res.status(200).json({
      success: true,
      message: `${count} notification(s) marquée(s) comme lues`,
      count
    });
  } catch (error) {
    console.error('❌ Erreur lors du marquage de toutes les notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage de toutes les notifications'
    });
  }
};

/**
 * Récupérer le compteur de notifications non lues
 */
const getUnreadCount = async (req, res) => {
  try {
    const adminId = req.user.id;

    const result = await getAdminNotifications(adminId, {
      limit: 0,
      unreadOnly: true
    });

    res.status(200).json({
      success: true,
      unreadCount: result.unreadCount
    });
  } catch (error) {
    console.error('❌ Erreur lors de la récupération du compteur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du compteur'
    });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount
};

