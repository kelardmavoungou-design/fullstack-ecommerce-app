const { Server } = require('socket.io');
const {
  createNewOrderNotification,
  createNewShopNotification,
  createNewUserNotification,
  createNewCampaignNotification,
  createNewDisputeNotification
} = require('./adminNotificationService');

// Stockage des connexions actives
const activeConnections = new Map(); // userId -> socket
const deliveryConnections = new Map(); // deliveryId -> { clientSocket, deliverySocket }
const adminConnections = new Map(); // adminId -> socket
const sellerConnections = new Map(); // sellerId -> socket

let io;

const initializeWebSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: [
        process.env.FRONTEND_URL || "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000"
      ],
      methods: ["GET", "POST", "PUT", "DELETE"],
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization"]
    },
    transports: ['polling', 'websocket'],
    pingTimeout: 60000,
    pingInterval: 25000,
    upgradeTimeout: 30000,
    allowEIO3: true,
    allowUpgrades: true
  });

  io.on('connection', (socket) => {
    console.log('🔌 Nouvelle connexion WebSocket:', socket.id);

    // Authentification de l'utilisateur
    socket.on('authenticate', (data) => {
      const { userId, userType } = data;
      console.log(`👤 Utilisateur ${userId} (${userType}) authentifié`);

      // Stocker la connexion
      activeConnections.set(userId, socket);
      socket.userId = userId;
      socket.userType = userType;

      // Stocker les connexions admin séparément
      if (userType === 'superadmin') {
        adminConnections.set(userId, socket);
        console.log(`👑 Admin ${userId} connecté pour notifications temps réel`);
      }
      
      // Stocker les connexions vendeur séparément
      if (userType === 'seller') {
        sellerConnections.set(userId, socket);
        console.log(`🏪 Vendeur ${userId} connecté pour notifications temps réel`);
      }

      socket.emit('authenticated', { success: true });
    });

    // Rejoindre une livraison (pour les clients et livreurs)
    socket.on('join-delivery', (data) => {
      const { deliveryId, userType } = data;
      console.log(`📦 ${userType} rejoint la livraison ${deliveryId}`);

      if (!deliveryConnections.has(deliveryId)) {
        deliveryConnections.set(deliveryId, {});
      }

      const deliveryRoom = deliveryConnections.get(deliveryId);
      deliveryRoom[userType] = socket;

      socket.deliveryId = deliveryId;
      socket.join(`delivery-${deliveryId}`);
    });

    // Mise à jour de position GPS
    socket.on('update-location', (data) => {
      const { deliveryId, latitude, longitude, userType } = data;

      console.log(`📍 Position mise à jour pour livraison ${deliveryId}: ${latitude}, ${longitude} (${userType})`);

      // Sauvegarder en base de données (optionnel pour historique)
      // TODO: Sauvegarder la position GPS

      // Diffuser la position aux autres participants
      const deliveryRoom = deliveryConnections.get(deliveryId);
      if (deliveryRoom) {
        // Envoyer au client si c'est le livreur qui bouge
        if (userType === 'delivery' && deliveryRoom.client) {
          deliveryRoom.client.emit('delivery-location-update', {
            latitude,
            longitude,
            timestamp: new Date().toISOString()
          });
        }

        // Envoyer au livreur si c'est le client qui bouge (optionnel)
        if (userType === 'client' && deliveryRoom.delivery) {
          deliveryRoom.delivery.emit('client-location-update', {
            latitude,
            longitude,
            timestamp: new Date().toISOString()
          });
        }
      }
    });

    // Mise à jour du statut de livraison
    socket.on('update-delivery-status', (data) => {
      const { deliveryId, status, progress, message } = data;

      console.log(`📊 Statut livraison ${deliveryId} mis à jour: ${status}`);

      // Diffuser le changement de statut
      io.to(`delivery-${deliveryId}`).emit('delivery-status-update', {
        deliveryId,
        status,
        progress,
        message,
        timestamp: new Date().toISOString()
      });
    });

    // Notification de progression de collecte
    socket.on('product-collected', (data) => {
      const { deliveryId, productName, progress, total, deliveryPersonName, shopName } = data;

      console.log(`✅ Produit collecté: ${productName} (${progress}/${total})`);

      // Notifier le client de la progression
      const deliveryRoom = deliveryConnections.get(deliveryId);
      if (deliveryRoom && deliveryRoom.client) {
        deliveryRoom.client.emit('product-collected', {
          productName,
          progress,
          total,
          message: `Produit "${productName}" récupéré (${progress}/${total})`
        });
      }

      // Notifier tous les admins connectés
      adminConnections.forEach((adminSocket, adminId) => {
        adminSocket.emit('admin-product-collected', {
          deliveryId,
          productName,
          progress,
          total,
          deliveryPersonName,
          shopName,
          message: `${deliveryPersonName} a collecté "${productName}" chez ${shopName} (${progress}/${total})`,
          timestamp: new Date().toISOString()
        });
      });
    });

    // Livraison prête pour départ
    socket.on('delivery-ready', (data) => {
      const { deliveryId, deliveryPersonName, totalProducts } = data;

      console.log(`🚚 Livraison ${deliveryId} prête pour départ`);

      const deliveryRoom = deliveryConnections.get(deliveryId);
      if (deliveryRoom && deliveryRoom.client) {
        deliveryRoom.client.emit('delivery-ready', {
          message: 'Tous vos produits ont été collectés. Le livreur est en route !'
        });
      }

      // Notifier tous les admins connectés
      adminConnections.forEach((adminSocket, adminId) => {
        adminSocket.emit('admin-delivery-ready', {
          deliveryId,
          deliveryPersonName,
          totalProducts,
          message: `${deliveryPersonName} a collecté tous les produits (${totalProducts}) et est prêt pour la livraison`,
          timestamp: new Date().toISOString()
        });
      });
    });

    // Livraison terminée
    socket.on('delivery-completed', (data) => {
      const { deliveryId, deliveryPersonName, buyerName } = data;

      console.log(`✅ Livraison ${deliveryId} terminée`);

      io.to(`delivery-${deliveryId}`).emit('delivery-completed', {
        message: 'Livraison terminée avec succès !'
      });

      // Notifier tous les admins connectés
      adminConnections.forEach((adminSocket, adminId) => {
        adminSocket.emit('admin-delivery-completed', {
          deliveryId,
          deliveryPersonName,
          buyerName,
          message: `Livraison #${deliveryId} terminée - ${deliveryPersonName} a livré à ${buyerName}`,
          timestamp: new Date().toISOString()
        });
      });

      // Nettoyer les connexions
      deliveryConnections.delete(deliveryId);
    });

    // Déconnexion
    socket.on('disconnect', () => {
      console.log('🔌 Déconnexion WebSocket:', socket.id);

      // Nettoyer les connexions actives
      if (socket.userId) {
        activeConnections.delete(socket.userId);

        // Nettoyer les connexions admin
        if (socket.userType === 'superadmin') {
          adminConnections.delete(socket.userId);
          console.log(`👑 Admin ${socket.userId} déconnecté`);
        }
      }

      // Nettoyer les connexions de livraison
      if (socket.deliveryId) {
        const deliveryRoom = deliveryConnections.get(socket.deliveryId);
        if (deliveryRoom) {
          if (deliveryRoom.client === socket) {
            deliveryRoom.client = null;
          }
          if (deliveryRoom.delivery === socket) {
            deliveryRoom.delivery = null;
          }

          // Supprimer la room si vide
          if (!deliveryRoom.client && !deliveryRoom.delivery) {
            deliveryConnections.delete(socket.deliveryId);
          }
        }
      }
    });
  });

  console.log('🚀 WebSocket server initialized');
  return io;
};

// Fonctions utilitaires pour envoyer des notifications
const notifyUser = (userId, event, data) => {
  const socket = activeConnections.get(userId);
  if (socket) {
    socket.emit(event, data);
    console.log(`📤 Notification ${event} envoyée à l'utilisateur ${userId}`);
    return true;
  }
  console.warn(`⚠️ Utilisateur ${userId} non connecté - notification ${event} non envoyée`);
  return false;
};

// Vérifier si un utilisateur est connecté
const isUserConnected = (userId) => {
  return activeConnections.has(userId);
};

// Obtenir le nombre de connexions par type d'utilisateur
const getConnectionStats = () => {
  const stats = {
    total: activeConnections.size,
    admins: adminConnections.size,
    deliveries: 0,
    others: 0
  };
  
  // Compter les livreurs connectés
  activeConnections.forEach((socket, userId) => {
    if (socket.userType === 'delivery') {
      stats.deliveries++;
    } else if (socket.userType !== 'superadmin') {
      stats.others++;
    }
  });
  
  return stats;
};

const notifyDeliveryParticipants = (deliveryId, event, data) => {
  io.to(`delivery-${deliveryId}`).emit(event, data);
  return true;
};

// Notifier tous les administrateurs d'une nouvelle commande
const notifyAdminsNewOrder = async (orderData) => {
  console.log(`📦 Notifying admins of new order #${orderData.orderId}`);
  
  // Sauvegarder la notification en base de données
  try {
    await createNewOrderNotification(orderData);
    console.log('✅ Notification sauvegardée en base de données');
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde de la notification:', error);
  }
  
  // Envoyer la notification en temps réel aux admins connectés
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-new-order', {
      orderId: orderData.orderId,
      buyerName: orderData.buyerName,
      shopName: orderData.shopName,
      total: orderData.total,
      timestamp: orderData.timestamp || new Date().toISOString(),
      message: `Nouvelle commande #${orderData.orderId} de ${orderData.buyerName} pour ${orderData.total} FCFA`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of new order (temps réel)`);
  return adminConnections.size > 0;
};

// Notifier tous les administrateurs d'une nouvelle campagne
const notifyAdminsNewCampaign = async (campaignData) => {
  console.log(`📢 Notifying admins of new campaign: ${campaignData.title}`);
  
  // Sauvegarder la notification en base de données
  try {
    await createNewCampaignNotification(campaignData);
    console.log('✅ Notification campagne sauvegardée en base de données');
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde de la notification:', error);
  }
  
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-campaign-notification', {
      campaignId: campaignData.id,
      title: campaignData.title,
      sellerName: campaignData.sellerName,
      shopName: campaignData.shopName,
      budget: campaignData.budget,
      timestamp: campaignData.timestamp || new Date().toISOString(),
      message: `Nouvelle campagne publicitaire en attente : "${campaignData.title}" par ${campaignData.sellerName} - ${campaignData.budget} F CFA`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of new campaign`);
  return adminConnections.size > 0;
};

// Notifier tous les administrateurs de l'approbation d'une campagne
const notifyAdminsCampaignApproved = async (campaignData) => {
  console.log(`✅ Notifying admins of campaign approval: ${campaignData.title}`);
  
  // Sauvegarder la notification en base de données
  try {
    const { createCampaignApprovedNotification } = require('./adminNotificationService');
    await createCampaignApprovedNotification(campaignData);
    console.log('✅ Notification approbation campagne sauvegardée en base de données');
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde de la notification:', error);
  }
  
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-campaign-approved', {
      campaignId: campaignData.id,
      title: campaignData.title,
      sellerName: campaignData.sellerName,
      shopName: campaignData.shopName,
      status: campaignData.status,
      adminName: campaignData.adminName,
      timestamp: new Date().toISOString(),
      message: `Campagne "${campaignData.title}" approuvée par ${campaignData.adminName} - Statut: ${campaignData.status === 'active' ? 'Active' : 'Programmée'}`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of campaign approval`);
  return adminConnections.size > 0;
};

// Notifier tous les administrateurs du rejet d'une campagne
const notifyAdminsCampaignRejected = async (campaignData) => {
  console.log(`❌ Notifying admins of campaign rejection: ${campaignData.title}`);
  
  // Sauvegarder la notification en base de données
  try {
    const { createCampaignRejectedNotification } = require('./adminNotificationService');
    await createCampaignRejectedNotification(campaignData);
    console.log('✅ Notification rejet campagne sauvegardée en base de données');
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde de la notification:', error);
  }
  
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-campaign-rejected', {
      campaignId: campaignData.id,
      title: campaignData.title,
      sellerName: campaignData.sellerName,
      shopName: campaignData.shopName,
      reason: campaignData.reason,
      refundAmount: campaignData.refundAmount,
      adminName: campaignData.adminName,
      timestamp: new Date().toISOString(),
      message: `Campagne "${campaignData.title}" rejetée par ${campaignData.adminName} - Vendeur remboursé: ${campaignData.refundAmount} F CFA`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of campaign rejection`);
  return adminConnections.size > 0;
};

// Notifier tous les administrateurs de l'activation des publicités
const notifyAdminsCampaignAdsActivated = async (campaignData) => {
  console.log(`🎯 Notifying admins of campaign ads activation: ${campaignData.title}`);
  
  // Sauvegarder la notification en base de données
  try {
    const { createCampaignAdsActivatedNotification } = require('./adminNotificationService');
    await createCampaignAdsActivatedNotification(campaignData);
    console.log('✅ Notification activation publicités sauvegardée en base de données');
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde de la notification:', error);
  }
  
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-campaign-ads-activated', {
      campaignId: campaignData.id,
      title: campaignData.title,
      sellerName: campaignData.sellerName,
      shopName: campaignData.shopName,
      adsCount: campaignData.adsCount,
      adminName: campaignData.adminName,
      timestamp: new Date().toISOString(),
      message: `Publicités activées pour "${campaignData.title}" par ${campaignData.adminName} - ${campaignData.adsCount} pub(s)`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of ads activation`);
  return adminConnections.size > 0;
};

// Notifier un vendeur que sa campagne a été approuvée
const notifySellerCampaignApproved = (sellerId, campaignData) => {
  console.log(`✅ Notifying seller ${sellerId} of campaign approval`);
  
  const sellerSocket = sellerConnections.get(sellerId);
  if (sellerSocket) {
    sellerSocket.emit('seller-campaign-approved', {
      campaignId: campaignData.campaignId,
      title: campaignData.title,
      status: campaignData.status,
      startDate: campaignData.startDate,
      endDate: campaignData.endDate,
      timestamp: new Date().toISOString(),
      message: `Votre campagne publicitaire "${campaignData.title}" a été approuvée et est maintenant ${campaignData.status === 'active' ? 'active' : 'programmée'} !`
    });
    console.log(`✅ Notified seller ${sellerId} of campaign approval`);
    return true;
  } else {
    console.warn(`⚠️ Seller ${sellerId} not connected - campaign approval notification not sent`);
    return false;
  }
};

// Notifier un vendeur que sa campagne a été rejetée
const notifySellerCampaignRejected = (sellerId, campaignData) => {
  console.log(`❌ Notifying seller ${sellerId} of campaign rejection`);
  
  const sellerSocket = sellerConnections.get(sellerId);
  if (sellerSocket) {
    const refundMessage = campaignData.refundAmount > 0 
      ? ` Montant remboursé : ${campaignData.refundAmount} F CFA.`
      : '';
      
    sellerSocket.emit('seller-campaign-rejected', {
      campaignId: campaignData.campaignId,
      title: campaignData.title,
      reason: campaignData.reason,
      refundAmount: campaignData.refundAmount,
      timestamp: new Date().toISOString(),
      message: `Votre campagne publicitaire "${campaignData.title}" a été rejetée. Raison : ${campaignData.reason}.${refundMessage}`
    });
    console.log(`✅ Notified seller ${sellerId} of campaign rejection`);
    return true;
  } else {
    console.warn(`⚠️ Seller ${sellerId} not connected - campaign rejection notification not sent`);
    return false;
  }
};

// Notifier tous les administrateurs d'un nouveau litige
const notifyAdminsNewDispute = async (disputeData) => {
  console.log(`⚖️ Notifying admins of new dispute: ${disputeData.title}`);
  
  // Sauvegarder la notification en base de données
  try {
    await createNewDisputeNotification(disputeData);
    console.log('✅ Notification litige sauvegardée en base de données');
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde de la notification:', error);
  }
  
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-dispute-notification', {
      disputeId: disputeData.id,
      title: disputeData.title,
      userName: disputeData.userName,
      type: disputeData.type,
      timestamp: new Date().toISOString(),
      message: `Nouveau litige signalé: "${disputeData.title}" par ${disputeData.userName}`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of new dispute`);
  return adminConnections.size > 0;
};

// Notifier tous les administrateurs d'une nouvelle boutique
const notifyAdminsNewShop = async (shopData) => {
  console.log(`🏪 Notifying admins of new shop: ${shopData.name}`);
  
  // Sauvegarder la notification en base de données
  try {
    await createNewShopNotification(shopData);
    console.log('✅ Notification boutique sauvegardée en base de données');
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde de la notification:', error);
  }
  
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-shop-notification', {
      shopId: shopData.id,
      name: shopData.name,
      sellerName: shopData.sellerName,
      description: shopData.description,
      category: shopData.category,
      timestamp: new Date().toISOString(),
      message: `Nouvelle boutique créée: "${shopData.name}" par ${shopData.sellerName}`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of new shop`);
  return adminConnections.size > 0;
};

// Notifier tous les administrateurs d'une livraison terminée
const notifyAdminsDeliveryCompleted = (deliveryData) => {
  console.log(`📦 Notifying admins of completed delivery: ${deliveryData.deliveryId}`);
  
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-delivery-completed', {
      deliveryId: deliveryData.deliveryId,
      orderId: deliveryData.orderId,
      deliveryPersonId: deliveryData.deliveryPersonId,
      timestamp: new Date().toISOString(),
      message: deliveryData.message || `Livraison #${deliveryData.deliveryId} terminée avec succès`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of completed delivery`);
  return adminConnections.size > 0;
};

// Notifier tous les administrateurs d'un nouvel utilisateur
const notifyAdminsNewUser = async (userData) => {
  console.log(`👤 Notifying admins of new user: ${userData.name}`);
  
  // Sauvegarder la notification en base de données
  try {
    await createNewUserNotification(userData);
    console.log('✅ Notification utilisateur sauvegardée en base de données');
  } catch (error) {
    console.error('❌ Erreur lors de la sauvegarde de la notification:', error);
  }
  
  adminConnections.forEach((adminSocket, adminId) => {
    adminSocket.emit('admin-user-notification', {
      userId: userData.id,
      name: userData.name,
      email: userData.email,
      role: userData.role,
      timestamp: new Date().toISOString(),
      message: `Nouvel utilisateur inscrit: ${userData.name} (${userData.role})`
    });
  });
  
  console.log(`✅ Notified ${adminConnections.size} admin(s) of new user`);
  return adminConnections.size > 0;
};

// ===== FONCTIONS DE NOTIFICATION POUR VENDEURS =====

// Notifier un vendeur spécifique d'une nouvelle commande dans sa boutique
const notifySellerNewOrder = (sellerId, orderData) => {
  console.log(`🛒 Notifying seller ${sellerId} of new order #${orderData.orderId}`);
  
  const sellerSocket = sellerConnections.get(sellerId);
  if (sellerSocket) {
    sellerSocket.emit('seller-new-order', {
      orderId: orderData.orderId,
      buyerName: orderData.buyerName,
      shopName: orderData.shopName,
      total: orderData.total,
      items: orderData.items || [],
      timestamp: new Date().toISOString(),
      message: `Nouvelle commande #${orderData.orderId} de ${orderData.buyerName} pour ${orderData.total} F CFA`
    });
    console.log(`✅ Notified seller ${sellerId} of new order`);
    return true;
  } else {
    console.warn(`⚠️ Seller ${sellerId} not connected - notification not sent`);
    return false;
  }
};

// Notifier un vendeur d'un changement de statut de commande
const notifySellerOrderStatusChange = (sellerId, orderData) => {
  console.log(`📦 Notifying seller ${sellerId} of order status change #${orderData.orderId}`);
  
  const sellerSocket = sellerConnections.get(sellerId);
  if (sellerSocket) {
    sellerSocket.emit('seller-order-status-change', {
      orderId: orderData.orderId,
      status: orderData.status,
      buyerName: orderData.buyerName,
      shopName: orderData.shopName,
      timestamp: new Date().toISOString(),
      message: `Commande #${orderData.orderId} - Statut: ${orderData.status}`
    });
    console.log(`✅ Notified seller ${sellerId} of order status change`);
    return true;
  } else {
    console.warn(`⚠️ Seller ${sellerId} not connected - status change notification not sent`);
    return false;
  }
};

const getActiveConnections = () => {
  return {
    users: activeConnections.size,
    admins: adminConnections.size,
    sellers: sellerConnections.size,
    deliveries: deliveryConnections.size
  };
};

module.exports = {
  initializeWebSocket,
  notifyUser,
  notifyDeliveryParticipants,
  notifyAdminsNewOrder,
  notifyAdminsNewCampaign,
  notifyAdminsCampaignApproved,
  notifyAdminsCampaignRejected,
  notifyAdminsCampaignAdsActivated,
  notifyAdminsNewDispute,
  notifyAdminsNewShop,
  notifyAdminsDeliveryCompleted,
  notifyAdminsNewUser,
  notifySellerNewOrder,
  notifySellerOrderStatusChange,
  notifySellerCampaignApproved,
  notifySellerCampaignRejected,
  getActiveConnections,
  isUserConnected,
  getConnectionStats
};