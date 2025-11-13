const {
  processCardPayment,
  processMobileMoneyPayment,
  processCashPayment,
  verifyDeliveryCode,
  getPaymentStatus,
  refundPayment,
  checkMtnMomoPaymentStatus,
  checkAirtelMoneyPaymentStatus,
  handleMtnMomoCallback,
  handleAirtelMoneyCallback
} = require('../services/paymentService');
const prisma = require('../config/prisma');
const pool = require('../config/database');

// Traiter le paiement par carte
const processCardPaymentController = async (req, res) => {
  try {
    const { orderId, paymentMethodId } = req.body;
    const userId = req.user.id;

    if (!orderId || !paymentMethodId) {
      return res.status(400).json({ message: 'L\'ID de commande et l\'ID de méthode de paiement sont requis' });
    }

    const result = await processCardPayment(orderId, { paymentMethodId });

    if (result.success) {
      res.status(200).json({
        message: 'Paiement par carte traité avec succès',
        paymentIntent: result.paymentIntent,
        payment: result.payment
      });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de traitement du paiement par carte:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Traiter le paiement par mobile money
const processMobileMoneyPaymentController = async (req, res) => {
  try {
    const { orderId, phoneNumber, provider } = req.body;
    const userId = req.user.id;

    if (!orderId || !phoneNumber) {
      return res.status(400).json({ message: 'L\'ID de commande et le numéro de téléphone sont requis' });
    }

    if (!provider || !['mtn', 'airtel'].includes(provider.toLowerCase())) {
      return res.status(400).json({ message: 'Fournisseur mobile money invalide. Utilisez "mtn" ou "airtel"' });
    }

    const result = await processMobileMoneyPayment(orderId, { phoneNumber, provider });

    if (result.success) {
      res.status(200).json({
        message: result.message,
        payment: result.payment,
        provider: result.provider,
        referenceId: result.referenceId,
        transactionId: result.transactionId
      });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de traitement du paiement par mobile money:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Traiter le paiement en espèces
const processCashPaymentController = async (req, res) => {
  try {
    const { orderId, shippingAddress } = req.body;
    const userId = req.user.id;

    if (!orderId || !shippingAddress) {
      return res.status(400).json({ message: 'L\'ID de commande et l\'adresse de livraison sont requis' });
    }

    const result = await processCashPayment(orderId, { shippingAddress });

    if (result.success) {
      res.status(200).json({
        message: result.message,
        payment: result.payment,
        deliveryCode: result.deliveryCode,
        qrCodeDataURL: result.qrCodeDataURL,
        qrCodeData: result.qrCodeData
      });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de traitement du paiement en espèces:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Vérifier le code de livraison
const verifyDeliveryCodeController = async (req, res) => {
  try {
    const { orderId, deliveryCode } = req.body;
    const userId = req.user.id;

    if (!orderId || !deliveryCode) {
      return res.status(400).json({ message: 'L\'ID de commande et le code de livraison sont requis' });
    }

    const result = await verifyDeliveryCode(orderId, deliveryCode);

    if (result.success) {
      res.status(200).json({ message: result.message });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de vérification du code de livraison:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir le statut du paiement
const getPaymentStatusController = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const userId = req.user.id;

    if (!paymentId) {
      return res.status(400).json({ message: 'L\'ID de paiement est requis' });
    }

    const result = await getPaymentStatus(paymentId);

    if (result.success) {
      res.status(200).json({ payment: result.payment });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur d\'obtention du statut du paiement:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Rembourser le paiement
const refundPaymentController = async (req, res) => {
  try {
    const { paymentId, refundAmount } = req.body;
    const userId = req.user.id;

    if (!paymentId || !refundAmount) {
      return res.status(400).json({ message: 'L\'ID de paiement et le montant de remboursement sont requis' });
    }

    const result = await refundPayment(paymentId, refundAmount);

    if (result.success) {
      res.status(200).json({
        message: 'Remboursement traité avec succès',
        refundResult: result.refundResult
      });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de remboursement du paiement:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Vérifier le statut du paiement MTN MoMo
const checkMtnMomoPaymentStatusController = async (req, res) => {
  try {
    const { referenceId } = req.params;
    const userId = req.user.id;

    if (!referenceId) {
      return res.status(400).json({ message: 'L\'ID de référence MTN MoMo est requis' });
    }

    const result = await checkMtnMomoPaymentStatus(referenceId);

    if (result.success) {
      res.status(200).json({
        message: 'Statut du paiement MTN MoMo récupéré avec succès',
        status: result.status,
        transactionId: result.transactionId
      });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de vérification du statut MTN MoMo:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Vérifier le statut du paiement Airtel Money
const checkAirtelMoneyPaymentStatusController = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const userId = req.user.id;

    if (!transactionId) {
      return res.status(400).json({ message: 'L\'ID de transaction Airtel Money est requis' });
    }

    const result = await checkAirtelMoneyPaymentStatus(transactionId);

    if (result.success) {
      res.status(200).json({
        message: 'Statut du paiement Airtel Money récupéré avec succès',
        status: result.status,
        airtelTransactionId: result.airtelTransactionId
      });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de vérification du statut Airtel Money:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Traiter le callback MTN MoMo
const handleMtnMomoCallbackController = async (req, res) => {
  try {
    const callbackData = req.body;

    if (!callbackData || !callbackData.referenceId || !callbackData.status) {
      return res.status(400).json({ message: 'Données de callback MTN MoMo invalides' });
    }

    const result = await handleMtnMomoCallback(callbackData);

    if (result.success) {
      res.status(200).json({ message: 'Callback MTN MoMo traité avec succès' });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de traitement du callback MTN MoMo:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Traiter le callback Airtel Money
const handleAirtelMoneyCallbackController = async (req, res) => {
  try {
    const callbackData = req.body;

    if (!callbackData || !callbackData.transaction) {
      return res.status(400).json({ message: 'Données de callback Airtel Money invalides' });
    }

    const result = await handleAirtelMoneyCallback(callbackData);

    if (result.success) {
      res.status(200).json({ message: 'Callback Airtel Money traité avec succès' });
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Erreur de traitement du callback Airtel Money:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Valider un code QR scanné par un livreur
const validateQRCodeController = async (req, res) => {
  try {
    console.log('🔍 validateQRCodeController appelé');
    console.log('User:', req.user);
    console.log('Body:', req.body);
    
    const { qrCodeData } = req.body;
    const deliveryPersonId = req.user.id;

    if (!qrCodeData) {
      return res.status(400).json({ message: 'Les données du code QR sont requises' });
    }

    // Vérifier que l'utilisateur est un livreur
    if (req.user.role !== 'delivery' && req.user.role !== 'superadmin') {
      console.log('❌ Rôle invalide:', req.user.role);
      return res.status(403).json({ message: 'Accès refusé. Rôle de livreur requis.' });
    }
    
    console.log('✅ Utilisateur autorisé:', req.user.role);

    let parsedData;
    let deliveryCode;
    let orderId;
    
    try {
      // Essayer de parser le code comme JSON (code QR complet)
      parsedData = JSON.parse(qrCodeData);
      if (parsedData.orderId && parsedData.deliveryCode) {
        orderId = parsedData.orderId;
        deliveryCode = parsedData.deliveryCode;
      } else {
        throw new Error('Not a complete QR code');
      }
    } catch (error) {
      // C'est probablement un code de validation simple (6 caractères)
      // Chercher la commande par code de livraison
      try {
        console.log('🔍 Recherche de commande avec code simple:', qrCodeData);
        console.log('🔍 deliveryPersonId:', deliveryPersonId);
        
        // Chercher d'abord par delivery_code (paiement en espèces) avec SQL raw
        // Utiliser LOWER() pour rendre la comparaison case-insensitive
        // Pour les commandes cash_on_delivery, on peut valider même si pas assigné à ce livreur
        const [orders] = await pool.query(`
          SELECT 
            o.*,
            u.full_name as buyer_name,
            u.phone_number as buyer_phone,
            s.name as shop_name,
            s.address as shop_address
          FROM orders o
          LEFT JOIN users u ON o.buyer_id = u.id
          LEFT JOIN shops s ON o.shop_id = s.id
          WHERE LOWER(o.delivery_code) = LOWER(?)
            AND (o.delivery_person_id = ? OR o.delivery_person_id IS NULL)
            AND o.status != 'delivered'
            AND o.payment_method = 'cash_on_delivery'
          LIMIT 1
        `, [qrCodeData, deliveryPersonId]);

        let order = orders.length > 0 ? orders[0] : null;

        // Si pas trouvé, chercher par validation_code dans la table deliveries
        if (!order) {
          console.log('🔍 Recherche dans la table deliveries...');
          const [deliveries] = await pool.query(`
            SELECT 
              o.*,
              u.full_name as buyer_name,
              u.phone_number as buyer_phone,
              s.name as shop_name,
              s.address as shop_address
            FROM deliveries d
            INNER JOIN orders o ON d.order_id = o.id
            LEFT JOIN users u ON o.buyer_id = u.id
            LEFT JOIN shops s ON o.shop_id = s.id
            WHERE LOWER(d.validation_code) = LOWER(?)
              AND d.delivery_person_id = ?
              AND d.status != 'livré'
            LIMIT 1
          `, [qrCodeData, deliveryPersonId]);

          if (deliveries.length > 0) {
            order = deliveries[0];
            console.log('✅ Commande trouvée via delivery.validation_code');
          }
        } else {
          console.log('✅ Commande trouvée via order.delivery_code');
        }
        
        console.log('🔍 Commande trouvée:', order ? 'Oui' : 'Non');

      if (!order) {
        return res.status(404).json({ message: 'Code de validation invalide ou commande non trouvée' });
      }

      // Si la commande n'est pas encore assignée au livreur, l'assigner automatiquement
      if (!order.delivery_person_id) {
        console.log('📝 Assignation automatique de la commande au livreur', deliveryPersonId);
        await pool.query(`
          UPDATE orders 
          SET delivery_person_id = ? 
          WHERE id = ?
        `, [deliveryPersonId, order.id]);
        order.delivery_person_id = deliveryPersonId;
      }

      return res.status(200).json({
        success: true,
        message: 'Code de validation confirmé avec succès',
        order: {
          id: order.id,
          orderNumber: `CMD-${order.id}`,
          total: parseFloat(order.total),
          status: order.status,
          buyer: {
            name: order.buyer_name,
            phone: order.buyer_phone
          },
          shop: {
            name: order.shop_name,
            address: order.shop_address
          },
          deliveryCode: order.delivery_code,
          shippingAddress: order.shipping_address
        }
        });
      } catch (dbError) {
        console.error('Erreur de base de données lors de la recherche de commande:', dbError);
        return res.status(500).json({ message: 'Erreur de base de données' });
      }
    }

    // Récupérer la commande depuis la base de données avec SQL raw
    let order;
    try {
      const [orders] = await pool.query(`
        SELECT 
          o.*,
          u.full_name as buyer_name,
          u.phone_number as buyer_phone,
          s.name as shop_name,
          s.address as shop_address
        FROM orders o
        LEFT JOIN users u ON o.buyer_id = u.id
        LEFT JOIN shops s ON o.shop_id = s.id
        WHERE o.id = ?
        LIMIT 1
      `, [orderId]);

      order = orders.length > 0 ? orders[0] : null;
    } catch (dbError) {
      console.error('Erreur de base de données lors de la récupération de commande:', dbError);
      return res.status(500).json({ message: 'Erreur de base de données' });
    }

    if (!order) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }

    // Vérifier que le code de livraison correspond
    if (order.delivery_code !== deliveryCode) {
      return res.status(400).json({ message: 'Code de livraison invalide' });
    }

    // Vérifier que la commande est assignée à ce livreur
    if (order.delivery_person_id !== deliveryPersonId) {
      return res.status(403).json({ message: 'Cette commande ne vous est pas assignée' });
    }

    // Vérifier le statut de la commande
    if (order.status === 'delivered') {
      return res.status(400).json({ message: 'Cette commande a déjà été livrée' });
    }

    res.status(200).json({
      success: true,
      message: 'Code QR validé avec succès',
      order: {
        id: order.id,
        orderNumber: `CMD-${order.id}`,
        total: parseFloat(order.total),
        status: order.status,
        buyer: {
          name: order.buyer_name,
          phone: order.buyer_phone
        },
        shop: {
          name: order.shop_name,
          address: order.shop_address
        },
        deliveryCode: order.delivery_code,
        shippingAddress: order.shipping_address
      }
    });
  } catch (error) {
    console.error('Erreur de validation du code QR:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

module.exports = {
  processCardPaymentController,
  processMobileMoneyPaymentController,
  processCashPaymentController,
  verifyDeliveryCodeController,
  getPaymentStatusController,
  refundPaymentController,
  checkMtnMomoPaymentStatusController,
  checkAirtelMoneyPaymentStatusController,
  handleMtnMomoCallbackController,
  handleAirtelMoneyCallbackController,
  validateQRCodeController
};