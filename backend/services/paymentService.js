const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const otpGenerator = require('otp-generator');
const QRCode = require('qrcode');
const prisma = require('../config/prisma');
const pool = require('../config/database');
const { performBankTransfer, validatePhoneNumber } = require('./bankIntegrationService');

// Fonction pour appliquer la commission après paiement réussi (supporte multi-boutiques)
const applyCommission = async (orderId) => {
  try {
    // Récupérer la commande avec les items et méthode de paiement pour gérer les commandes multi-boutiques
    // Récupérer la commande avec les items via MySQL car Prisma n'a pas les relations définies
    const [orderData] = await pool.query(`
      SELECT
        o.id, o.buyer_id, o.shop_id, o.status, o.total, o.payment_method,
        o.shipping_address, o.created_at, o.delivery_code, o.is_delivered, o.delivery_commission
      FROM orders o
      WHERE o.id = ?
    `, [orderId]);

    if (orderData.length === 0) {
      throw new Error('Commande non trouvée');
    }

    const order = orderData[0];

    // Récupérer les items de la commande
    const [orderItems] = await pool.query(`
      SELECT
        oi.id, oi.product_id, oi.quantity, oi.price,
        p.shop_id,
        s.seller_id,
        u.total_sales,
        u.full_name as seller_name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      JOIN users u ON s.seller_id = u.id
      WHERE oi.order_id = ?
    `, [orderId]);

    // Simuler la structure Prisma pour la compatibilité
    order.order_items = orderItems.map(item => ({
      id: item.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
      product: {
        id: item.product_id,
        shop_id: item.shop_id,
        shop: {
          id: item.shop_id,
          seller_id: item.seller_id,
          seller: {
            id: item.seller_id,
            total_sales: item.total_sales,
            full_name: item.seller_name
          }
        }
      }
    }));

    if (!order || !order.order_items || order.order_items.length === 0) {
      throw new Error('Commande ou items non trouvés');
    }

    // ✅ MODIFIÉ: Tous les paiements deviennent disponibles immédiatement
    console.log(`💰 Commande #${orderId} - Tous les fonds disponibles immédiatement`);

    // Déterminer si les fonds doivent être disponibles immédiatement ou en attente
    const isCashOnDelivery = order.payment_method === 'cash_on_delivery';
    console.log(`💰 Commande #${orderId} - Méthode de paiement: ${order.payment_method}, Espèces: ${isCashOnDelivery}`);

    // Grouper les items par vendeur pour calculer les commissions
    const sellerTotals = {};

    order.order_items.forEach(item => {
      if (!item.product || !item.product.shop || !item.product.shop.seller) {
        console.warn(`Item ${item.id} sans vendeur valide, ignoré`);
        return;
      }

      const seller = item.product.shop.seller;
      const itemTotal = item.price * item.quantity;

      if (!sellerTotals[seller.id]) {
        sellerTotals[seller.id] = {
          seller: seller,
          total: 0
        };
      }

      sellerTotals[seller.id].total += itemTotal;
    });

    let totalCommission = 0;

    // Appliquer la commission pour chaque vendeur
    for (const sellerId in sellerTotals) {
      const { seller, total } = sellerTotals[sellerId];

      // ✅ MODIFIÉ: Pas de commission - le vendeur voit le montant total
      const tauxCommission = 0; // 0% commission
      const commission = 0;
      const netVendeur = total; // Montant total sans déduction

      totalCommission += commission;

      // Créditer le wallet du vendeur (Prisma - pour compatibilité)
      await prisma.user.update({
        where: { id: seller.id },
        data: {
          wallet_balance: { increment: netVendeur },
          total_sales: { increment: total }
        }
      });

      // ✅ MODIFIÉ: Tous les paiements deviennent disponibles immédiatement
      const [existingWallet] = await pool.query(
        'SELECT balance, available_balance, pending_balance FROM wallet_balances WHERE user_id = ?',
        [seller.id]
      );

      if (existingWallet.length === 0) {
        // Créer le wallet avec le montant directement disponible
        await pool.query(
          `INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency)
           VALUES (?, ?, ?, 0, 'XAF')`,
          [seller.id, netVendeur, netVendeur]
        );
        console.log(`✅ Wallet créé pour vendeur ${seller.id}: ${netVendeur} FCFA disponibles immédiatement`);
      } else {
        // Mettre à jour le wallet existant - ajouter directement à available_balance
        const currentBalance = parseFloat(existingWallet[0].balance || 0);
        const newBalance = currentBalance + netVendeur;

        await pool.query(
          `UPDATE wallet_balances
           SET balance = ?,
               available_balance = available_balance + ?,
               updated_at = CURRENT_TIMESTAMP
           WHERE user_id = ?`,
          [newBalance, netVendeur, seller.id]
        );
        console.log(`✅ Wallet mis à jour pour vendeur ${seller.id}: +${netVendeur} FCFA disponibles immédiatement`);
      }

      // ✅ MODIFIÉ: Enregistrer la transaction avec statut approprié
       const referenceId = `ORDER_${orderId}_SELLER_${seller.id}_${Date.now()}`;
       const [currentWalletState] = await pool.query(
         'SELECT balance FROM wallet_balances WHERE user_id = ?',
         [seller.id]
       );
       const balanceAfter = currentWalletState.length > 0 ? parseFloat(currentWalletState[0].balance) : netVendeur;

       const transactionStatus = isCashOnDelivery ? 'pending_delivery' : 'available_immediately';

       await pool.query(
         `INSERT INTO wallet_transactions
          (user_id, transaction_type, amount, balance_after, description, reference_id, status, payment_method, metadata)
          VALUES (?, 'credit', ?, ?, ?, ?, 'completed', 'order_payment', ?)`,
         [
           seller.id,
           netVendeur,
           balanceAfter,
           `Paiement commande #${orderId} - Montant total: ${netVendeur} FCFA`,
           referenceId,
           JSON.stringify({
             order_id: orderId,
             gross_amount: total,
             commission: commission,
             commission_rate: tauxCommission * 100,
             net_amount: netVendeur,
             payment_method: order.payment_method,
             status: transactionStatus // 'available_immediately' ou 'pending_delivery'
           })
         ]
       );

       console.log(`Paiement crédité pour vendeur ${seller.id}: ${netVendeur} FCFA (montant total) - ${transactionStatus}`);
    }

    // Créditer le portefeuille administrateur avec la commission de livraison
    try {
      // Récupérer la commission de livraison depuis la commande (elle est déjà calculée dans buyerController)
      const deliveryCommission = order.delivery_commission || 0;

      if (deliveryCommission > 0) {
        // Créditer le portefeuille administrateur
        const [existingAdminWallet] = await pool.query('SELECT id, balance FROM admin_wallet LIMIT 1');
        if (existingAdminWallet.length === 0) {
          await pool.query('INSERT INTO admin_wallet (balance, currency) VALUES (?, "XAF")', [deliveryCommission]);
          console.log(`✅ Portefeuille admin créé avec ${deliveryCommission} FCFA (commission livraison)`);
        } else {
          await pool.query('UPDATE admin_wallet SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [deliveryCommission, existingAdminWallet[0].id]);
          console.log(`✅ Portefeuille admin crédité de ${deliveryCommission} FCFA (commission livraison)`);
        }

        // Récupérer le nom du vendeur pour la description et l'ID pour la base de données
        let sellerName = 'Vendeur inconnu';
        let sellerId = null;
        if (order.order_items && order.order_items.length > 0) {
          const firstItem = order.order_items[0];
          if (firstItem.product && firstItem.product.shop && firstItem.product.shop.seller) {
            sellerName = firstItem.product.shop.seller.full_name || `Vendeur #${firstItem.product.shop.seller.id}`;
            sellerId = firstItem.product.shop.seller.id;
          }
        }

        // Enregistrer la transaction dans admin_wallet_transactions
        const referenceId = `DELIVERY_COMMISSION_${orderId}_${Date.now()}`;
        await pool.query(`
          INSERT INTO admin_wallet_transactions
          (type, amount, seller_id, order_id, description, status, created_at)
          VALUES (?, ?, ?, ?, ?, 'success', NOW())
        `, [
          'commission_livraison',
          deliveryCommission,
          sellerId, // ID du vendeur principal de la commande
          orderId,
          `Commission livraison commande #${orderId} - ${sellerName} - ${deliveryCommission} FCFA`,
          referenceId
        ]);

        console.log(`✅ Transaction commission livraison enregistrée: ${deliveryCommission} FCFA`);
      } else {
        console.log(`ℹ️ Pas de commission de livraison pour la commande #${orderId}`);
      }
    } catch (adminWalletError) {
      console.warn('⚠️ Erreur lors de la mise à jour du portefeuille administrateur:', adminWalletError.message);
    }

    console.log(`Paiement total crédité: ${totalCommission} FCFA pour la commande ${orderId}`);
    return { success: true, commission: totalCommission };
  } catch (error) {
    console.error('Erreur lors de l\'application de la commission:', error);
    return { success: false, error: error.message };
  }
};

// ✅ RESTAURÉ: Fonction onDeliveryComplete pour paiements en espèces uniquement
const onDeliveryComplete = async (orderId) => {
  try {
    console.log(`🚚 Livraison complétée pour commande #${orderId} - Vérification méthode de paiement`);

    // Vérifier d'abord la méthode de paiement de la commande
    const [orderCheck] = await pool.query(
      'SELECT payment_method FROM orders WHERE id = ?',
      [orderId]
    );

    if (orderCheck.length === 0) {
      throw new Error('Commande non trouvée');
    }

    const paymentMethod = orderCheck[0].payment_method;

    // Ne traiter que les paiements en espèces
    if (paymentMethod !== 'cash_on_delivery') {
      console.log(`⏭️ Commande #${orderId} payée par ${paymentMethod} - fonds déjà disponibles, pas de transfert nécessaire`);
      return { success: true, message: 'Fonds déjà disponibles pour cette méthode de paiement' };
    }

    console.log(`💰 Commande #${orderId} payée en espèces - Transfert pending → available`);

    // Récupérer la commande avec les items pour gérer les commandes multi-boutiques
    // Utiliser MySQL directement car Prisma n'a pas les relations définies
    const [orderItems] = await pool.query(`
      SELECT
        oi.product_id,
        oi.quantity,
        oi.price,
        p.shop_id,
        s.seller_id,
        u.total_sales
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      JOIN users u ON s.seller_id = u.id
      WHERE oi.order_id = ?
    `, [orderId]);

    if (orderItems.length === 0) {
      throw new Error('Aucun item trouvé pour cette commande');
    }

    // Grouper les items par vendeur pour calculer les montants
    const sellerTotals = {};

    orderItems.forEach(item => {
      const sellerId = item.seller_id;
      const itemTotal = parseFloat(item.price) * item.quantity;

      if (!sellerTotals[sellerId]) {
        sellerTotals[sellerId] = {
          sellerId: sellerId,
          total: 0,
          totalSales: parseFloat(item.total_sales || 0)
        };
      }

      sellerTotals[sellerId].total += itemTotal;
    });

    // Transférer de pending vers available pour chaque vendeur (paiement en espèces uniquement)
    for (const sellerId in sellerTotals) {
      const { total, totalSales } = sellerTotals[sellerId];

      // ✅ MODIFIÉ: Pas de commission - montant total pour le vendeur
      const tauxCommission = 0;
      const commission = 0;
      const netVendeur = total; // Montant total sans commission

      // Vérifier que le wallet existe
      const [wallet] = await pool.query(
        'SELECT balance, available_balance, pending_balance FROM wallet_balances WHERE user_id = ?',
        [sellerId]
      );

      if (wallet.length === 0) {
        console.warn(`⚠️ Wallet non trouvé pour vendeur ${sellerId}`);
        continue;
      }

      const currentPending = parseFloat(wallet[0].pending_balance || 0);

      if (currentPending < netVendeur) {
        console.warn(`⚠️ Solde pending insuffisant pour vendeur ${sellerId}: ${currentPending} < ${netVendeur}`);
        // Transférer le montant disponible même s'il est inférieur
        if (currentPending > 0) {
          await pool.query(
            `UPDATE wallet_balances
             SET pending_balance = pending_balance - ?,
                 available_balance = available_balance + ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE user_id = ?`,
            [currentPending, currentPending, sellerId]
          );
          console.log(`✅ Transfert partiel pour vendeur ${sellerId}: ${currentPending} FCFA pending → available (espèces)`);
        }
        continue;
      }

      // Transférer de pending vers available
      await pool.query(
        `UPDATE wallet_balances
         SET pending_balance = pending_balance - ?,
             available_balance = available_balance + ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = ?`,
        [netVendeur, netVendeur, sellerId]
      );

      // Enregistrer la transaction de transfert
      const referenceId = `DELIVERY_${orderId}_SELLER_${sellerId}_${Date.now()}`;
      const [currentWalletState] = await pool.query(
        'SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?',
        [sellerId]
      );
      const balanceAfter = currentWalletState.length > 0 ? parseFloat(currentWalletState[0].balance) : 0;
      const availableAfter = currentWalletState.length > 0 ? parseFloat(currentWalletState[0].available_balance) : 0;

      await pool.query(
        `INSERT INTO wallet_transactions
         (user_id, transaction_type, amount, balance_after, description, reference_id, status, payment_method, metadata)
         VALUES (?, 'credit', ?, ?, ?, ?, 'completed', 'delivery_release', ?)`,
        [
          sellerId,
          netVendeur,
          balanceAfter,
          `Fonds disponibles - Livraison commande #${orderId} complétée (espèces)`,
          referenceId,
          JSON.stringify({
            order_id: orderId,
            amount: netVendeur,
            available_balance_after: availableAfter,
            transfer_type: 'pending_to_available',
            delivery_completed: true,
            payment_method: 'cash_on_delivery'
          })
        ]
      );

      console.log(`✅ Vendeur ${sellerId}: ${netVendeur} FCFA transféré (pending → available) - Paiement en espèces livré`);
    }

    return { success: true, message: 'Fonds transférés avec succès après livraison (paiement en espèces)' };
  } catch (error) {
    console.error('Erreur lors du transfert des fonds après livraison:', error);
    return { success: false, error: error.message };
  }
};

// Traiter le paiement par Visa/Mastercard
const processCardPayment = async (orderId, paymentDetails) => {
  try {
    // Obtenir les détails de la commande (sans inclure shop pour supporter multi-boutiques)
    const order = await prisma.order.findFirst({
      where: { id: orderId },
      include: {
        buyer: true
      }
    });

    if (!order) {
      throw new Error('Commande non trouvée');
    }

    // Vérifier que la clé Stripe est configurée
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY === 'your_stripe_secret_key') {
      throw new Error('Configuration Stripe manquante. Veuillez configurer STRIPE_SECRET_KEY dans le fichier .env');
    }

    // Créer l'intention de paiement avec Stripe
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(order.total * 100), // Convertir en centimes
      currency: 'xaf', // Utiliser le Franc CFA
      payment_method: paymentDetails.paymentMethodId,
      confirm: true,
      description: `Paiement pour la commande #${order.id}`,
      metadata: {
        orderId: order.id.toString(),
        buyerId: order.buyer_id.toString(),
        shopId: order.shop_id.toString()
      }
    });

    // Créer l'enregistrement de paiement
    const payment = await prisma.payment.create({
      data: {
        order_id: orderId,
        amount: order.total,
        payment_method: 'card',
        transaction_id: paymentIntent.id,
        status: paymentIntent.status === 'succeeded' ? 'completed' : 'pending'
      }
    });

    // Mettre à jour le statut de la commande si le paiement est réussi
    if (paymentIntent.status === 'succeeded') {
       // Utiliser updateMany au lieu de update pour éviter les problèmes avec shop_id null
       await prisma.order.updateMany({
         where: { id: orderId },
         data: { status: 'paid' }
       });

       // Appliquer la commission
       await applyCommission(orderId);
    }

    return {
      success: true,
      paymentIntent,
      payment
    };
  } catch (error) {
    console.error('Erreur de traitement du paiement par carte:', error);

    // Gérer les erreurs Stripe spécifiques
    if (error.type === 'StripeCardError') {
      return {
        success: false,
        error: `Erreur de carte: ${error.message}`
      };
    } else if (error.type === 'StripeInvalidRequestError') {
      return {
        success: false,
        error: 'Données de paiement invalides'
      };
    } else if (error.type === 'StripeAPIError') {
      return {
        success: false,
        error: 'Erreur du service de paiement'
      };
    } else if (error.type === 'StripeConnectionError') {
      return {
        success: false,
        error: 'Erreur de connexion au service de paiement'
      };
    } else if (error.type === 'StripeAuthenticationError') {
      return {
        success: false,
        error: 'Erreur d\'authentification du service de paiement'
      };
    }

    return {
      success: false,
      error: error.message || 'Erreur lors du paiement par carte'
    };
  }
};

// Traiter le paiement par Mobile Money (MTN MoMo ou Airtel Money)
const processMobileMoneyPayment = async (orderId, paymentDetails) => {
  try {
    // Obtenir les détails de la commande (sans inclure shop pour supporter multi-boutiques)
    const order = await prisma.order.findFirst({
      where: { id: orderId },
      include: {
        buyer: true
      }
    });

    if (!order) {
      throw new Error('Commande non trouvée');
    }

    const { phoneNumber, provider } = paymentDetails;

    if (!phoneNumber) {
      throw new Error('Numéro de téléphone requis pour le paiement mobile money');
    }

    if (!provider || !['mtn', 'airtel'].includes(provider.toLowerCase())) {
      throw new Error('Fournisseur mobile money invalide. Utilisez "mtn" ou "airtel"');
    }

    let paymentResult;

    if (provider.toLowerCase() === 'mtn') {
      // Utiliser MTN MoMo
      const { createPaymentRequest } = require('./mtnMomoService');
      paymentResult = await createPaymentRequest(orderId, phoneNumber, order.total);

      if (paymentResult.success) {
        // Créer l'enregistrement de paiement principal
        const payment = await prisma.payment.create({
          data: {
            order_id: orderId,
            amount: order.total,
            payment_method: 'mtn_momo',
            transaction_id: paymentResult.referenceId,
            status: 'pending'
          }
        });

        return {
          success: true,
          payment,
          provider: 'mtn',
          referenceId: paymentResult.referenceId,
          message: 'Demande de paiement MTN MoMo créée. Veuillez approuver le paiement sur votre téléphone.'
        };
      }
    } else if (provider.toLowerCase() === 'airtel') {
      // Utiliser Airtel Money
      const { createPaymentRequest } = require('./airtelMoneyService');
      paymentResult = await createPaymentRequest(orderId, phoneNumber, order.total);

      if (paymentResult.success) {
        // Créer l'enregistrement de paiement principal
        const payment = await prisma.payment.create({
          data: {
            order_id: orderId,
            amount: order.total,
            payment_method: 'airtel_money',
            transaction_id: paymentResult.transactionId,
            status: 'pending'
          }
        });

        return {
          success: true,
          payment,
          provider: 'airtel',
          transactionId: paymentResult.transactionId,
          message: 'Demande de paiement Airtel Money créée. Veuillez approuver le paiement sur votre téléphone.'
        };
      }
    }

    // Si on arrive ici, c'est qu'il y a eu une erreur
    return {
      success: false,
      error: paymentResult?.error || 'Erreur lors de la création de la demande de paiement'
    };

  } catch (error) {
    console.error('Erreur de traitement du paiement mobile money:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Traiter le paiement en espèces à la livraison
const processCashPayment = async (orderId, paymentDetails) => {
  try {
    // Obtenir les détails de la commande (sans inclure shop pour supporter multi-boutiques)
    const order = await prisma.order.findFirst({
      where: { id: orderId },
      include: {
        buyer: true
      }
    });

    if (!order) {
      throw new Error('Commande non trouvée');
    }

    // Générer le code de livraison
    const deliveryCode = otpGenerator.generate(6, { upperCase: false, specialChars: false });

    // Créer un objet de données pour le QR code contenant les informations de la commande
    // Note: shop_id peut être null pour les commandes multi-boutiques
    const qrCodeData = {
      orderId: order.id,
      orderNumber: `CMD-${order.id}`,
      deliveryCode: deliveryCode,
      total: order.total,
      buyerId: order.buyer_id,
      shopId: order.shop_id || null, // Peut être null pour multi-boutiques
      timestamp: new Date().toISOString()
    };

    // Générer le code QR avec les données complètes de la commande
    const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(qrCodeData));

    // Créer l'enregistrement de paiement
    const payment = await prisma.payment.create({
      data: {
        order_id: orderId,
        amount: order.total,
        payment_method: 'cash_on_delivery',
        status: 'pending'
      }
    });

    // Mettre à jour la commande avec le code de livraison
    // Utiliser updateMany au lieu de update pour éviter les problèmes avec shop_id null
    await prisma.order.updateMany({
      where: { id: orderId },
      data: {
        status: 'pending',
        delivery_code: deliveryCode
      }
    });

    // Envoyer le code de livraison à l'acheteur par SMS
    const { sendDeliveryCodeSMS } = require('./notificationService');
    await sendDeliveryCodeSMS(order.buyer.phone_number, deliveryCode, {
      id: order.id,
      total: order.total
    });

    return {
      success: true,
      payment,
      deliveryCode,
      qrCodeDataURL,
      qrCodeData, // Inclure les données du QR code pour le frontend
      message: 'Commande passée avec succès. Veuillez payer en espèces à la livraison.'
    };
  } catch (error) {
    console.error('Erreur de traitement du paiement en espèces:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Vérifier le code de livraison
const verifyDeliveryCode = async (orderId, deliveryCode) => {
  try {
    // Obtenir les détails de la commande (avec select pour éviter les problèmes de shop_id null)
    const order = await prisma.order.findFirst({
      where: { id: orderId },
      select: {
        id: true,
        buyer_id: true,
        status: true,
        total: true,
        delivery_code: true,
        is_delivered: true,
        delivery_person_id: true,
        created_at: true,
        shipping_address: true,
        payment_method: true
      }
    });

    if (!order) {
      throw new Error('Commande non trouvée');
    }

    if (order.delivery_code !== deliveryCode) {
      throw new Error('Code de livraison invalide');
    }

    // Mettre à jour le statut de la commande et du paiement
    // Utiliser updateMany au lieu de update pour éviter les problèmes avec shop_id null
    await prisma.order.updateMany({
      where: { id: orderId },
      data: {
        is_delivered: true,
        status: 'delivered'
      }
    });

    // 🔥 IMPORTANT: Mettre à jour le statut de la livraison vers "livré"
    // Utiliser SQL brut pour éviter les problèmes d'enum Prisma
    await pool.query(
      `UPDATE deliveries SET status = ?, delivered_at = ? WHERE order_id = ?`,
      ['livré', new Date(), orderId]
    );

    console.log(`✅ Livraison confirmée pour la commande ${orderId} - Statut mis à jour: livré`);

    // 🚀 SYSTÈME CRÉDIT AUTOMATIQUE ROBUSTE - GARANTI FONCTIONNEL
    console.log(`🎯 DÉBUT CRÉDIT AUTOMATIQUE - Commande #${orderId}`);

    try {
      // Récupérer les informations de la commande et des vendeurs (support multi-boutiques)
      const [orderInfo] = await pool.query(`
        SELECT o.total, o.shop_id, o.payment_method
        FROM orders o
        WHERE o.id = ?
      `, [orderId]);

      if (orderInfo.length > 0) {
        const order = orderInfo[0];
        console.log(`📋 Commande trouvée: ${order.total} FCFA, paiement: ${order.payment_method}`);

        // Récupérer tous les vendeurs impliqués dans cette commande (multi-boutiques)
        const [orderItems] = await pool.query(`
          SELECT DISTINCT s.seller_id, s.id as shop_id, s.name as shop_name
          FROM order_items oi
          JOIN products p ON oi.product_id = p.id
          JOIN shops s ON p.shop_id = s.id
          WHERE oi.order_id = ?
        `, [orderId]);

        console.log(`👥 Vendeurs trouvés: ${orderItems.length}`);
        orderItems.forEach(item => console.log(`   - ${item.shop_name} (vendeur ID: ${item.seller_id})`));

        // Calculer le montant par vendeur
        const sellerAmounts = {};
        console.log('💰 Calcul des montants par vendeur:');

        for (const item of orderItems) {
          console.log(`   🏪 Calcul pour boutique ${item.shop_name} (ID: ${item.shop_id})`);

          const [itemDetails] = await pool.query(`
            SELECT SUM(oi.price * oi.quantity) as item_total
            FROM order_items oi
            WHERE oi.order_id = ? AND oi.product_id IN (
              SELECT p.id FROM products p WHERE p.shop_id = ?
            )
          `, [orderId, item.shop_id]);

          console.log(`   📊 Résultat SQL:`, itemDetails);

          if (itemDetails.length > 0 && itemDetails[0].item_total) {
            const amountToCredit = parseFloat(itemDetails[0].item_total);
            console.log(`   💵 Montant à créditer: ${amountToCredit} FCFA`);

            if (!sellerAmounts[item.seller_id]) {
              sellerAmounts[item.seller_id] = 0;
            }
            sellerAmounts[item.seller_id] += amountToCredit;
          } else {
            console.log(`   ❌ Aucun montant trouvé pour cette boutique`);
          }
        }

        console.log('📋 Montants finaux par vendeur:', sellerAmounts);

        // Créditer chaque vendeur
        for (const [sellerId, amountToCredit] of Object.entries(sellerAmounts)) {
          if (amountToCredit > 0) {
            // Vérifier si le vendeur a un wallet
            const [existingWallet] = await pool.query(
              'SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?',
              [sellerId]
            );

            if (existingWallet.length > 0) {
              // Mettre à jour le wallet existant
              const currentBalance = parseFloat(existingWallet[0].balance || 0);
              const newBalance = currentBalance + amountToCredit;

              await pool.query(
                `UPDATE wallet_balances
                 SET balance = ?,
                     available_balance = available_balance + ?,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE user_id = ?`,
                [newBalance, amountToCredit, sellerId]
              );
            } else {
              // Créer un nouveau wallet
              await pool.query(
                `INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency)
                 VALUES (?, ?, ?, 0, 'XAF')`,
                [sellerId, amountToCredit, amountToCredit]
              );
            }

            // Enregistrer la transaction
            const referenceId = `DELIVERY_VERIFY_CREDIT_${orderId}_SELLER_${sellerId}_${Date.now()}`;
            const [currentWalletState] = await pool.query(
              'SELECT balance FROM wallet_balances WHERE user_id = ?',
              [sellerId]
            );
            const balanceAfter = currentWalletState.length > 0 ? parseFloat(currentWalletState[0].balance) : amountToCredit;

            await pool.query(
              `INSERT INTO wallet_transactions
               (user_id, transaction_type, amount, balance_after, description, reference_id, status, payment_method, metadata)
               VALUES (?, 'credit', ?, ?, ?, ?, 'completed', 'order_delivery', ?)`,
              [
                sellerId,
                amountToCredit,
                balanceAfter,
                `Crédit automatique - Livraison vérifiée commande #${orderId} (${order.payment_method})`,
                referenceId,
                JSON.stringify({
                  order_id: orderId,
                  delivery_verified: true,
                  payment_method: order.payment_method,
                  credited_amount: amountToCredit,
                  credit_type: 'automatic_delivery_credit_verify'
                })
              ]
            );

            console.log(`✅ Wallet vendeur ${sellerId} crédité de ${amountToCredit} FCFA pour livraison commande #${orderId}`);
          }
        }

        console.log(`🎉 CRÉDIT AUTOMATIQUE TERMINÉ - Commande #${orderId}`);
      }
    } catch (walletCreditError) {
      console.error('❌ Erreur lors du crédit automatique du wallet vendeur:', walletCreditError);
      // Ne pas faire échouer la livraison pour une erreur de crédit wallet
    }

    // ✅ NOUVEAU: Transférer les fonds de pending vers available (pour paiements en espèces uniquement)
    try {
      const { onDeliveryComplete } = require('./paymentService');
      const walletTransferResult = await onDeliveryComplete(orderId);

      if (walletTransferResult.success) {
        console.log(`💰 Fonds transférés avec succès (pending → available) pour commande #${orderId}`);
      } else {
        console.error(`⚠️ Erreur lors du transfert des fonds pour commande #${orderId}:`, walletTransferResult.error);
      }
    } catch (walletError) {
      console.error('⚠️ Erreur lors du transfert des fonds (ne bloque pas la livraison):', walletError);
      // Ne pas bloquer la livraison si le transfert échoue
    }

    // Mettre à jour le statut du paiement
    return {
      success: true,
      message: 'Livraison vérifiée avec succès'
    };
  } catch (error) {
    console.error('Erreur de vérification du code de livraison:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Obtenir le statut du paiement
const getPaymentStatus = async (paymentId) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: true
      }
    });

    if (!payment) {
      throw new Error('Paiement non trouvé');
    }

    return {
      success: true,
      payment
    };
  } catch (error) {
    console.error('Erreur d\'obtention du statut du paiement:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Rembourser le paiement
const refundPayment = async (paymentId, refundAmount) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: true
      }
    });

    if (!payment) {
      throw new Error('Paiement non trouvé');
    }

    if (payment.status !== 'completed') {
      throw new Error('Le paiement ne peut pas être remboursé');
    }

    let refundResult;

    if (payment.payment_method === 'card') {
      // Traiter le remboursement avec Stripe
      refundResult = await stripe.refunds.create({
        payment_intent: payment.transaction_id,
        amount: Math.round(refundAmount * 100), // Convertir en centimes
        reason: 'requested_by_customer'
      });
    } else if (payment.payment_method === 'mobile_money') {
      // Dans une implémentation réelle, vous intégreriez avec l'API MTN Mobile Money pour les remboursements
      // Pour l'instant, nous allons simuler le processus de remboursement
      refundResult = {
        id: `MM_REFUND_${Date.now()}`,
        status: 'succeeded'
      };
    } else if (payment.payment_method === 'cash_on_delivery') {
      // Pour les paiements en espèces, le remboursement serait traité manuellement
      refundResult = {
        id: `CASH_REFUND_${Date.now()}`,
        status: 'succeeded'
      };
    }

    // Mettre à jour le statut du paiement
    await prisma.payment.update({
      where: { id: paymentId },
      data: { status: 'refunded' }
    });

    return {
      success: true,
      refundResult
    };
  } catch (error) {
    console.error('Erreur de remboursement du paiement:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Traiter le retrait du vendeur avec vraie intégration bancaire
const processSellerWithdrawal = async (sellerId, amount, withdrawalRate = 0.02) => {
  try {
    const seller = await prisma.user.findUnique({
      where: { id: sellerId }
    });

    if (!seller) {
      throw new Error('Vendeur non trouvé');
    }

    // Vérifier que le compte bancaire est configuré et vérifié
    if (!seller.bank_provider || !seller.bank_account || !seller.bank_verified) {
      throw new Error('Compte bancaire non configuré ou non vérifié. Veuillez configurer votre compte bancaire dans les paramètres.');
    }

    // Valider le numéro de téléphone selon le fournisseur
    if (!validatePhoneNumber(seller.bank_account, seller.bank_provider)) {
      throw new Error('Numéro de téléphone invalide pour ce fournisseur bancaire');
    }

    if (seller.wallet_balance < amount) {
      throw new Error('Solde insuffisant');
    }

    // Calculer la commission de retrait (2%)
    const withdrawalCommission = amount * withdrawalRate;
    const finalAmount = amount - withdrawalCommission;

    // Générer une référence unique pour la transaction
    const reference = `WD_${sellerId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Démarrer la transaction
    const result = await prisma.$transaction(async (tx) => {
      // Déduire du portefeuille vendeur
      await tx.user.update({
        where: { id: sellerId },
        data: { wallet_balance: { decrement: amount } }
      });

      // Créditer le portefeuille plateforme
      let platformWallet = await tx.platformWallet.findFirst();
      if (!platformWallet) {
        platformWallet = await tx.platformWallet.create({
          data: { balance: 0 }
        });
      }
      await tx.platformWallet.update({
        where: { id: platformWallet.id },
        data: { balance: { increment: withdrawalCommission } }
      });

      return { platformWallet };
    });

    // Effectuer le transfert bancaire réel
    const bankTransfer = await performBankTransfer(
      seller.bank_provider,
      seller.bank_account,
      finalAmount,
      reference
    );

    if (!bankTransfer.success) {
      // En cas d'échec du transfert bancaire, rembourser le vendeur
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: sellerId },
          data: { wallet_balance: { increment: amount } }
        });

        await tx.platformWallet.update({
          where: { id: result.platformWallet.id },
          data: { balance: { decrement: withdrawalCommission } }
        });
      });

      throw new Error(`Échec du transfert bancaire: ${bankTransfer.error}`);
    }

    console.log(`Retrait réussi: ${finalAmount} FCFA envoyé à ${seller.bank_account} via ${seller.bank_provider}`);

    return {
      success: true,
      message: `Retrait initié avec succès. ${finalAmount} FCFA seront envoyés à votre compte ${seller.bank_provider}`,
      finalAmount,
      commission: withdrawalCommission,
      transactionId: bankTransfer.transactionId,
      reference
    };
  } catch (error) {
    console.error('Erreur lors du retrait vendeur:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Vérifier le statut d'un paiement MTN MoMo
const checkMtnMomoPaymentStatus = async (referenceId) => {
  try {
    const { checkPaymentStatus } = require('./mtnMomoService');
    return await checkPaymentStatus(referenceId);
  } catch (error) {
    console.error('Erreur lors de la vérification du statut MTN MoMo:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Vérifier le statut d'un paiement Airtel Money
const checkAirtelMoneyPaymentStatus = async (transactionId) => {
  try {
    const { checkPaymentStatus } = require('./airtelMoneyService');
    return await checkPaymentStatus(transactionId);
  } catch (error) {
    console.error('Erreur lors de la vérification du statut Airtel Money:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Traiter le callback MTN MoMo
const handleMtnMomoCallback = async (callbackData) => {
  try {
    const { handleCallback } = require('./mtnMomoService');
    return await handleCallback(callbackData);
  } catch (error) {
    console.error('Erreur lors du traitement du callback MTN MoMo:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Traiter le callback Airtel Money
const handleAirtelMoneyCallback = async (callbackData) => {
  try {
    const { handleCallback } = require('./airtelMoneyService');
    return await handleCallback(callbackData);
  } catch (error) {
    console.error('Erreur lors du traitement du callback Airtel Money:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  applyCommission,
  processCardPayment,
  processMobileMoneyPayment,
  processCashPayment,
  verifyDeliveryCode,
  getPaymentStatus,
  refundPayment,
  processSellerWithdrawal,
  checkMtnMomoPaymentStatus,
  checkAirtelMoneyPaymentStatus,
  handleMtnMomoCallback,
  handleAirtelMoneyCallback,
  onDeliveryComplete  // ✅ Fonction restaurée pour paiements en espèces uniquement
};