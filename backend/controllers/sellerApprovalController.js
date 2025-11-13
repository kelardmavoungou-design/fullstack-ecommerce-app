const pool = require('../config/database');
const { 
  getPendingSellerApprovals, 
  approveProductCollection, 
  getSellerDeliveryHistory 
} = require('../services/deliveryManagementService');

// Récupérer les approbations en attente pour un vendeur
const getPendingApprovals = async (req, res) => {
  try {
    const sellerId = req.user.id;
    
    const result = await getPendingSellerApprovals(sellerId);
    
    if (!result.success) {
      return res.status(500).json({ 
        success: false, 
        message: 'Erreur lors de la récupération des approbations',
        error: result.error 
      });
    }
    
    res.json({
      success: true,
      message: `${result.pendingApprovals.length} approbation(s) en attente`,
      data: result.pendingApprovals
    });
    
  } catch (error) {
    console.error('Erreur dans getPendingApprovals:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur du serveur',
      error: error.message 
    });
  }
};

// Approuver ou rejeter une collection de produit
const approveCollection = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { collectionId, approved, rejectionReason } = req.body;
    
    if (!collectionId || typeof approved !== 'boolean') {
      return res.status(400).json({ 
        success: false, 
        message: 'ID de collection et statut d\'approbation requis' 
      });
    }
    
    if (!approved && !rejectionReason) {
      return res.status(400).json({ 
        success: false, 
        message: 'Raison de rejet requise' 
      });
    }
    
    const result = await approveProductCollection(
      collectionId, 
      sellerId, 
      approved, 
      rejectionReason
    );
    
    if (!result.success) {
      return res.status(500).json({ 
        success: false, 
        message: 'Erreur lors de l\'approbation',
        error: result.error 
      });
    }
    
    const statusCode = approved ? 200 : 200;
    res.status(statusCode).json({
      success: true,
      message: result.message,
      data: result.collection
    });
    
  } catch (error) {
    console.error('Erreur dans approveCollection:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur du serveur',
      error: error.message 
    });
  }
};

// Récupérer l'historique des livraisons pour un vendeur
const getDeliveryHistory = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { limit = 50 } = req.query;
    
    const result = await getSellerDeliveryHistory(sellerId, parseInt(limit));
    
    if (!result.success) {
      return res.status(500).json({ 
        success: false, 
        message: 'Erreur lors de la récupération de l\'historique',
        error: result.error 
      });
    }
    
    res.json({
      success: true,
      message: `${result.history.length} entrée(s) d'historique récupérée(s)`,
      data: result.history
    });
    
  } catch (error) {
    console.error('Erreur dans getDeliveryHistory:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur du serveur',
      error: error.message 
    });
  }
};

// Approuver toutes les collections en attente pour une livraison
const approveAllCollections = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { deliveryId } = req.body;
    
    if (!deliveryId) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID de livraison requis' 
      });
    }
    
    // Récupérer toutes les collections en attente pour cette livraison
    const pendingApprovals = await getPendingSellerApprovals(sellerId);
    
    if (!pendingApprovals.success) {
      return res.status(500).json({ 
        success: false, 
        message: 'Erreur lors de la récupération des approbations',
        error: pendingApprovals.error 
      });
    }
    
    const deliveryCollections = pendingApprovals.pendingApprovals.filter(
      approval => approval.deliveryId === deliveryId
    );
    
    if (deliveryCollections.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Aucune collection en attente pour cette livraison' 
      });
    }
    
    const results = [];
    let successCount = 0;
    let errorCount = 0;
    
    for (const collection of deliveryCollections) {
      const result = await approveProductCollection(collection.id, sellerId, true);
      if (result.success) {
        successCount++;
        results.push({
          collectionId: collection.id,
          productName: collection.product.name,
          status: 'approved'
        });
      } else {
        errorCount++;
        results.push({
          collectionId: collection.id,
          productName: collection.product.name,
          status: 'error',
          error: result.error
        });
      }
    }
    
    res.json({
      success: true,
      message: `${successCount} collection(s) approuvée(s), ${errorCount} erreur(s)`,
      data: {
        deliveryId,
        totalCollections: deliveryCollections.length,
        approved: successCount,
        errors: errorCount,
        results
      }
    });
    
  } catch (error) {
    console.error('Erreur dans approveAllCollections:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erreur du serveur',
      error: error.message 
    });
  }
};

// Récupérer les demandes d'approbation de récupération en attente
const getApprovalRequests = async (req, res) => {
  try {
    const sellerId = req.user.id;

    console.log(`📋 Récupération des demandes d'approbation pour le vendeur ${sellerId}`);

    // Récupérer les demandes depuis delivery_product_collections pour les boutiques du vendeur
    const [requests] = await pool.query(`
      SELECT DISTINCT
        d.id as deliveryId,
        d.order_id as orderId,
        dpc.shop_id as shopId,
        s.name as shopName,
        MIN(dpc.id) as minCollectionId,
        d.assigned_at as requestedAt,
        o.total as orderTotal,
        o.shipping_address as deliveryAddress,
        u_buyer.full_name as customerName,
        u_delivery.full_name as deliveryPersonName,
        u_delivery.phone_number as deliveryPersonPhone,
        COUNT(DISTINCT dpc.product_id) as productCount
      FROM delivery_product_collections dpc
      JOIN deliveries d ON dpc.delivery_id = d.id
      JOIN orders o ON d.order_id = o.id
      JOIN shops s ON dpc.shop_id = s.id
      JOIN users u_buyer ON o.buyer_id = u_buyer.id
      JOIN users u_delivery ON d.delivery_person_id = u_delivery.id
      WHERE s.seller_id = ?
        AND dpc.status = 'awaiting_approval'
        AND dpc.collected_at IS NULL
        AND dpc.seller_approved_at IS NULL
      GROUP BY d.id, d.order_id, dpc.shop_id, s.name, o.total, o.shipping_address, 
               u_buyer.full_name, u_delivery.full_name, u_delivery.phone_number, d.assigned_at
      ORDER BY d.assigned_at DESC
    `, [sellerId]);

    console.log(`✅ ${requests.length} demande(s) trouvée(s) pour le vendeur ${sellerId}`);

    // Formater les résultats
    const formattedRequests = requests.map(req => ({
      id: req.minCollectionId, // Utiliser l'ID de la première collection comme clé unique
      deliveryId: req.deliveryId,
      orderId: req.orderId,
      shopId: req.shopId,
      shopName: req.shopName,
      deliveryPersonName: req.deliveryPersonName,
      deliveryPersonPhone: req.deliveryPersonPhone,
      orderTotal: `${req.orderTotal} F CFA`,
      customerName: req.customerName,
      deliveryAddress: req.deliveryAddress,
      requestedAt: req.requestedAt,
      productCount: req.productCount,
      status: 'pending'
    }));

    console.log('📦 Demandes formatées:', formattedRequests);

    res.status(200).json({
      success: true,
      requests: formattedRequests
    });
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des demandes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};

const approvePickupRequest = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { deliveryId, shopId } = req.body;
    
    console.log(`✅ Vendeur ${sellerId} approuve la récupération - Livraison: ${deliveryId}, Boutique: ${shopId}`);
    
    if (!deliveryId) {
      return res.status(400).json({ 
        success: false,
        message: 'ID de livraison requis' 
      });
    }

    // Vérifier que le vendeur possède bien cette boutique
    const [shops] = await pool.query(
      'SELECT id FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(403).json({ 
        success: false,
        message: 'Vous n\'êtes pas autorisé à approuver cette boutique' 
      });
    }

    // Approuver toutes les collections de produits pour cette boutique et cette livraison
    await pool.query(
      `UPDATE delivery_product_collections 
       SET seller_approved_at = NOW(), 
           collected_by = ?, 
           status = 'approved',
           notes = 'Approuvé par le vendeur'
       WHERE delivery_id = ? AND shop_id = ? AND status = 'awaiting_approval'`,
      [sellerId, deliveryId, shopId]
    );

    console.log(`✅ Produits approuvés pour la boutique ${shopId} de la livraison ${deliveryId}`);

    // Récupérer les informations de la livraison pour notifier le livreur
    const [deliveries] = await pool.query(
      `SELECT d.id, d.delivery_person_id, o.id as order_id, s.name as shop_name
       FROM deliveries d
       JOIN orders o ON d.order_id = o.id
       LEFT JOIN shops s ON s.id = ?
       WHERE d.id = ?`,
      [shopId, deliveryId]
    );

    if (deliveries.length > 0) {
      const delivery = deliveries[0];
      const deliveryPersonId = delivery.delivery_person_id;
      
      // Créer une notification pour le livreur
      const notificationMessage = `✅ Le vendeur de la boutique "${delivery.shop_name}" a approuvé la récupération des produits de la commande #${delivery.order_id}.`;
      
      await pool.query(
        `INSERT INTO notifications (user_id, message, is_read, created_at)
         VALUES (?, ?, FALSE, NOW())`,
        [deliveryPersonId, notificationMessage]
      );

      // Envoyer une notification WebSocket au livreur
      try {
        const { notifyUser, isUserConnected } = require('../services/websocketService');
        
        if (isUserConnected(deliveryPersonId)) {
          notifyUser(deliveryPersonId, 'approval-response', {
            deliveryId: deliveryId,
            orderId: delivery.order_id,
            shopId: shopId,
            shopName: delivery.shop_name,
            approved: true,
            message: notificationMessage
          });
          console.log(`📱 Notification WebSocket envoyée au livreur ${deliveryPersonId}`);
        }
      } catch (websocketError) {
        console.error('Erreur WebSocket:', websocketError);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Récupération approuvée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de l\'approbation:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};

const rejectPickupRequest = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { deliveryId, shopId, reason } = req.body;
    
    console.log(`❌ Vendeur ${sellerId} refuse la récupération - Livraison: ${deliveryId}, Boutique: ${shopId}`);
    
    if (!deliveryId) {
      return res.status(400).json({ 
        success: false,
        message: 'ID de livraison requis' 
      });
    }

    // Vérifier que le vendeur possède bien cette boutique
    const [shops] = await pool.query(
      'SELECT id FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(403).json({ 
        success: false,
        message: 'Vous n\'êtes pas autorisé à refuser cette boutique' 
      });
    }

    // Refuser toutes les collections de produits pour cette boutique et cette livraison
    await pool.query(
      `UPDATE delivery_product_collections 
       SET status = 'rejected', notes = ?
       WHERE delivery_id = ? AND shop_id = ?`,
      [reason || 'Refusé par le vendeur', deliveryId, shopId]
    );

    console.log(`❌ Produits refusés pour la boutique ${shopId} de la livraison ${deliveryId}`);

    // Récupérer les informations de la livraison pour notifier le livreur
    const [deliveries] = await pool.query(
      `SELECT d.id, d.delivery_person_id, o.id as order_id, s.name as shop_name
       FROM deliveries d
       JOIN orders o ON d.order_id = o.id
       LEFT JOIN shops s ON s.id = ?
       WHERE d.id = ?`,
      [shopId, deliveryId]
    );

    if (deliveries.length > 0) {
      const delivery = deliveries[0];
      const deliveryPersonId = delivery.delivery_person_id;
      
      // Créer une notification pour le livreur
      const notificationMessage = `❌ Le vendeur de la boutique "${delivery.shop_name}" a refusé la récupération des produits de la commande #${delivery.order_id}. Raison: ${reason || 'Non spécifiée'}`;
      
      await pool.query(
        `INSERT INTO notifications (user_id, message, is_read, created_at)
         VALUES (?, ?, FALSE, NOW())`,
        [deliveryPersonId, notificationMessage]
      );

      // Envoyer une notification WebSocket au livreur
      try {
        const { notifyUser, isUserConnected } = require('../services/websocketService');
        
        if (isUserConnected(deliveryPersonId)) {
          notifyUser(deliveryPersonId, 'approval-response', {
            deliveryId: deliveryId,
            orderId: delivery.order_id,
            shopId: shopId,
            shopName: delivery.shop_name,
            approved: false,
            reason: reason,
            message: notificationMessage
          });
          console.log(`📱 Notification WebSocket envoyée au livreur ${deliveryPersonId}`);
        }
      } catch (websocketError) {
        console.error('Erreur WebSocket:', websocketError);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Récupération refusée'
    });
  } catch (error) {
    console.error('Erreur lors du refus:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur serveur',
      error: error.message
    });
  }
};

module.exports = {
  getPendingApprovals,
  approveCollection,
  getDeliveryHistory,
  approveAllCollections,
  getApprovalRequests,
  approvePickupRequest,
  rejectPickupRequest
};
