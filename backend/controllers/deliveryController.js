const pool = require('../config/database');

// Obtenir les livraisons assignées au livreur
const getAssignedDeliveries = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id;
    console.log(`🚚 [getAssignedDeliveries] Requête du livreur ID: ${deliveryPersonId}`);

    // ✅ NOUVEAU: Requête modifiée pour supporter shop_id NULL (commandes multi-boutiques)
    const [deliveries] = await pool.query(
      `SELECT d.id, d.status, d.assigned_at, d.picked_up_at, d.delivered_at, d.notes,
              o.id as order_id, o.total, o.shipping_address, o.delivery_code, o.created_at as order_date,
              u.full_name as buyer_name, u.phone_number as buyer_phone, u.email as buyer_email,
              s.name as shop_name, s.phone as shop_phone, s.email as shop_email, s.address as shop_address,
              oi.product_id, oi.quantity, oi.price,
              p.name as product_name, p.image as product_image,
              p.shop_id as product_shop_id,
              ps.name as product_shop_name,
              seller.full_name as seller_name
       FROM deliveries d
       JOIN orders o ON d.order_id = o.id
       JOIN users u ON o.buyer_id = u.id
       LEFT JOIN shops s ON o.shop_id = s.id
       LEFT JOIN order_items oi ON o.id = oi.order_id
       LEFT JOIN products p ON oi.product_id = p.id
       LEFT JOIN shops ps ON p.shop_id = ps.id
       LEFT JOIN users seller ON ps.seller_id = seller.id
       WHERE d.delivery_person_id = ?
       ORDER BY d.assigned_at DESC`,
      [deliveryPersonId]
    );

    // Récupérer les statuts d'approbation des boutiques depuis delivery_product_collections
    const deliveryIds = [...new Set(deliveries.map(d => d.id))];
    let collections = [];
    
    // Seulement si on a des IDs de livraison
    if (deliveryIds.length > 0) {
      try {
        const [collectionsResult] = await pool.query(
          `SELECT dpc.delivery_id, dpc.shop_id, dpc.status, dpc.collected_at,
                  dpc.seller_approved_at,
                  COUNT(*) as total_products,
                  SUM(CASE WHEN dpc.collected_at IS NOT NULL THEN 1 ELSE 0 END) as collected_products
           FROM delivery_product_collections dpc
           WHERE dpc.delivery_id IN (?)
           GROUP BY dpc.delivery_id, dpc.shop_id, dpc.status, dpc.collected_at, dpc.seller_approved_at`,
          [deliveryIds]
        );
        collections = collectionsResult;
        console.log(`🔍 Collections récupérées:`, JSON.stringify(collections, null, 2));
      } catch (error) {
        console.warn('⚠️ Erreur lors de la récupération des collections (table peut-être vide):', error.message);
        // Continuer sans les collections
      }
    }

    // Créer une map des statuts d'approbation par boutique
    const shopApprovalMap = new Map();
    if (collections && collections.length > 0) {
      collections.forEach(col => {
        const key = `${col.delivery_id}-${col.shop_id}`;
        // Déterminer le statut basé sur le workflow complet:
        // - Si status = 'pending' et seller_approved_at = NULL => 'en_attente' (livreur doit demander)
        // - Si status = 'awaiting_approval' => 'en_attente_approbation_vendeur'
        // - Si seller_approved_at existe => 'approuvé'
        // - Si collected_at existe => 'collecte_en_cours' ou 'approuvé'
        let approvalStatus = 'en_attente';
        
        if (col.collected_at) {
          approvalStatus = 'approuvé'; // Déjà collecté
        } else if (col.seller_approved_at) {
          approvalStatus = 'approuvé'; // Vendeur a approuvé, prêt à collecter
        } else if (col.status === 'awaiting_approval') {
          approvalStatus = 'en_attente_approbation_vendeur'; // Demande envoyée, en attente
        } else if (col.status === 'pending') {
          approvalStatus = 'en_attente'; // État initial, livreur doit demander
        }
        
        console.log(`📊 Mappage boutique ${col.shop_id} (delivery ${col.delivery_id}): DB status='${col.status}', seller_approved='${col.seller_approved_at}', collected='${col.collected_at}' => approvalStatus='${approvalStatus}'`);
        
        shopApprovalMap.set(key, {
          status: approvalStatus,
          totalProducts: col.total_products,
          collectedProducts: col.collected_products
        });
      });
    }

    // ✅ NOUVEAU: Grouper les livraisons par ID et regrouper les items + boutiques
    const groupedDeliveries = deliveries.reduce((acc, row) => {
      const deliveryId = row.id;
      if (!acc[deliveryId]) {
        acc[deliveryId] = {
          id: row.id,
          status: row.status,
          assigned_at: row.assigned_at,
          picked_up_at: row.picked_up_at,
          delivered_at: row.delivered_at,
          notes: row.notes,
          order: {
            id: row.order_id,
            total: row.total,
            shipping_address: row.shipping_address,
            delivery_code: row.delivery_code,
            order_date: row.order_date,
            buyer: {
              name: row.buyer_name,
              phone: row.buyer_phone,
              email: row.buyer_email
            },
            shop: {
              name: row.shop_name || 'Plusieurs boutiques',
              phone: row.shop_phone,
              email: row.shop_email,
              address: row.shop_address
            },
            items: [],
            shops: {}, // Map des boutiques pour multi-boutiques
            productCollections: [] // Structure pour les collectes de produits
          }
        };
      }

      // Ajouter l'item s'il existe
      if (row.product_id) {
        const item = {
          product_id: row.product_id,
          name: row.product_name,
          quantity: row.quantity,
          price: row.price,
          image: row.product_image,
          shop_id: row.product_shop_id,
          shop_name: row.product_shop_name,
          seller_name: row.seller_name
        };
        
        acc[deliveryId].order.items.push(item);
        
        // ✅ NOUVEAU: Construire la structure shops pour multi-boutiques avec statut d'approbation
        if (row.product_shop_id) {
          if (!acc[deliveryId].order.shops[row.product_shop_id]) {
            const approvalKey = `${deliveryId}-${row.product_shop_id}`;
            const approvalInfo = shopApprovalMap.get(approvalKey);
            
            const finalApprovalStatus = approvalInfo ? approvalInfo.status : 'en_attente';
            console.log(`🏪 Construction boutique ${row.product_shop_name} (ID: ${row.product_shop_id}) - Key: ${approvalKey}, ApprovalInfo: ${approvalInfo ? 'found' : 'NOT FOUND'}, Status: ${finalApprovalStatus}`);
            
            acc[deliveryId].order.shops[row.product_shop_id] = {
              id: row.product_shop_id,
              name: row.product_shop_name,
              seller_name: row.seller_name,
              products: [],
              approvalStatus: finalApprovalStatus
            };
          }
          acc[deliveryId].order.shops[row.product_shop_id].products.push(item);
        }
      }

      return acc;
    }, {});

    const result = Object.values(groupedDeliveries);

    console.log(`✅ [getAssignedDeliveries] Retour de ${result.length} livraisons pour livreur ${deliveryPersonId}`);
    console.log(`📦 Statuts des livraisons:`, result.map(d => ({ id: d.id, status: d.status })));

    res.status(200).json({
      deliveries: result
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des livraisons:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Mettre à jour le statut d'une livraison
const updateDeliveryStatus = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id;
    const { deliveryId, status, notes, validationCode } = req.body;

    if (!deliveryId || !status) {
      return res.status(400).json({ message: 'ID de livraison et statut requis' });
    }

    const validStatuses = ['en_attente', 'en_attente_approbation_vendeur', 'collecte_en_cours', 'en_route', 'livré', 'échoué'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Statut invalide' });
    }

    // Pour la livraison finale, vérifier le code de validation
    if (status === 'livré') {
      if (!validationCode) {
        return res.status(400).json({ message: 'Code de validation requis pour confirmer la livraison' });
      }
    }

    // Vérifier que la livraison appartient au livreur
    const [deliveries] = await pool.query(
      'SELECT d.id, d.order_id, o.delivery_code FROM deliveries d JOIN orders o ON d.order_id = o.id WHERE d.id = ? AND d.delivery_person_id = ?',
      [deliveryId, deliveryPersonId]
    );

    if (deliveries.length === 0) {
      return res.status(404).json({ message: 'Livraison non trouvée ou vous n\'êtes pas autorisé à la modifier' });
    }

    const delivery = deliveries[0];

    // Vérifier le code de validation pour la livraison finale
    if (status === 'livré') {
      if (delivery.delivery_code !== validationCode) {
        return res.status(400).json({ message: 'Code de validation incorrect' });
      }
    }

    // Vérifier l'approbation du vendeur avant de passer en "en_route"
    if (status === 'en_route') {
      const [pendingCollections] = await pool.query(
        `SELECT COUNT(*) as count 
         FROM delivery_product_collections 
         WHERE delivery_id = ? 
         AND status = 'pending' 
         AND seller_approval_required = true 
         AND seller_approved_at IS NULL`,
        [deliveryId]
      );

      const pendingCount = pendingCollections[0].count;
      if (pendingCount > 0) {
        return res.status(400).json({ 
          message: `${pendingCount} produit(s) en attente d'approbation du vendeur. Vous ne pouvez pas passer en livraison.` 
        });
      }

      const [rejectedCollections] = await pool.query(
        `SELECT COUNT(*) as count 
         FROM delivery_product_collections 
         WHERE delivery_id = ? 
         AND status = 'rejected'`,
        [deliveryId]
      );

      const rejectedCount = rejectedCollections[0].count;
      if (rejectedCount > 0) {
        return res.status(400).json({ 
          message: `${rejectedCount} produit(s) rejeté(s) par le vendeur. Impossible de procéder à la livraison.` 
        });
      }
    }

    // Mettre à jour le statut et les timestamps appropriés
    const updateData = { status };
    const now = new Date();

    if (status === 'collecte_en_cours' && !deliveries[0].picked_up_at) {
      updateData.picked_up_at = now;
      
      // Marquer toutes les collections comme collectées
      try {
        await pool.query(
          `UPDATE delivery_product_collections 
           SET collected_at = ?, collected_by = ?
           WHERE delivery_id = ? AND seller_approved_at IS NOT NULL AND collected_at IS NULL`,
          [now, deliveryPersonId, deliveryId]
        );
        console.log(`✅ Collections marquées comme collectées pour la livraison #${deliveryId}`);
      } catch (collectionError) {
        console.error('❌ Erreur lors de la mise à jour des collections:', collectionError);
      }
      
      // Créer une notification pour l'acheteur (commande expédiée)
      try {
        const { createOrderShippedNotification } = require('../services/buyerNotificationService');
        
        // Récupérer les informations de la commande et de la boutique
        const [orderInfo] = await pool.query(`
          SELECT o.buyer_id, o.shop_id, s.name as shop_name 
          FROM orders o 
          LEFT JOIN shops s ON o.shop_id = s.id 
          WHERE o.id = ?
        `, [delivery.order_id]);
        
        if (orderInfo && orderInfo.length > 0) {
          const { buyer_id, shop_name } = orderInfo[0];
          const notificationResult = await createOrderShippedNotification(
            buyer_id, 
            delivery.order_id, 
            shop_name || 'Notre boutique'
          );
          
          if (notificationResult.success) {
            console.log(`📱 Notification d\'expédition créée pour l\'acheteur ${buyer_id} - Commande #${delivery.order_id}`);
          } else {
            console.error('❌ Échec de création de notification d\'expédition:', notificationResult.error);
          }
        }
      } catch (shippedNotificationError) {
        console.error('❌ Erreur lors de la création de la notification d\'expédition:', shippedNotificationError);
        // Ne pas faire échouer la mise à jour pour une erreur de notification
      }
    } else if (status === 'livré' && !deliveries[0].delivered_at) {
      updateData.delivered_at = now;
      // Mettre à jour le statut de la commande
      await pool.query('UPDATE orders SET status = ?, is_delivered = true WHERE id = ?',
        ['delivered', delivery.order_id]);

      console.log(`🎯 DÉBUT CRÉDIT AUTOMATIQUE - Commande #${delivery.order_id}`);

      // ✅ SYSTÈME CRÉDIT AUTOMATIQUE ROBUSTE - GARANTI FONCTIONNEL
      console.log(`🚀 [AUTO-CREDIT] DÉBUT - Commande #${delivery.order_id}`);

      try {
        // Récupérer les informations de la commande et des vendeurs (support multi-boutiques)
        const [orderInfo] = await pool.query(`
          SELECT o.total, o.shop_id, o.payment_method, o.shop_total, o.shop_subtotal
          FROM orders o
          WHERE o.id = ?
        `, [delivery.order_id]);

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
          `, [delivery.order_id]);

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
            `, [delivery.order_id, item.shop_id]);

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
              const referenceId = `DELIVERY_CREDIT_${delivery.order_id}_SELLER_${sellerId}_${Date.now()}`;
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
                  `Crédit automatique - Livraison commande #${delivery.order_id} (${order.payment_method})`,
                  referenceId,
                  JSON.stringify({
                    order_id: delivery.order_id,
                    delivery_completed: true,
                    payment_method: order.payment_method,
                    credited_amount: amountToCredit,
                    credit_type: 'automatic_delivery_credit'
                  })
                ]
              );

              console.log(`✅ Wallet vendeur ${sellerId} crédité de ${amountToCredit} FCFA pour livraison commande #${delivery.order_id}`);
            }
          }

          console.log(`🎉 CRÉDIT AUTOMATIQUE TERMINÉ - Commande #${delivery.order_id}`);
        }
      } catch (walletCreditError) {
        console.error('❌ Erreur lors du crédit automatique du wallet vendeur:', walletCreditError);
        // Ne pas faire échouer la livraison pour une erreur de crédit wallet
      }

      // ✅ NOUVEAU: Transférer les fonds de pending vers available (pour paiements en espèces uniquement)
      try {
        const { onDeliveryComplete } = require('../services/paymentService');
        const walletTransferResult = await onDeliveryComplete(delivery.order_id);

        if (walletTransferResult.success) {
          console.log(`💰 Fonds transférés avec succès (pending → available) pour commande #${delivery.order_id}`);
        } else {
          console.error(`⚠️ Erreur lors du transfert des fonds pour commande #${delivery.order_id}:`, walletTransferResult.error);
        }
      } catch (walletError) {
        console.error('⚠️ Erreur lors du transfert des fonds (ne bloque pas la livraison):', walletError);
        // Ne pas bloquer la livraison si le transfert échoue
      }
      
      // Notifier les administrateurs de la livraison terminée
      try {
        const { notifyAdminsDeliveryCompleted } = require('../services/websocketService');
        notifyAdminsDeliveryCompleted({
          deliveryId: deliveryId,
          orderId: delivery.order_id,
          deliveryPersonId: deliveryPersonId,
          message: `Livraison #${deliveryId} terminée avec succès`
        });
        console.log(`📦 Notification de livraison terminée envoyée aux admins pour la commande #${delivery.order_id}`);
      } catch (notificationError) {
        console.error('Erreur lors de la notification admin de livraison terminée:', notificationError);
      }

      // Créer une notification pour l'acheteur
      try {
        const { createOrderDeliveredNotification } = require('../services/buyerNotificationService');
        
        // Récupérer les informations de la commande et de la boutique
        const [orderInfo] = await pool.query(`
          SELECT o.buyer_id, o.shop_id, s.name as shop_name 
          FROM orders o 
          LEFT JOIN shops s ON o.shop_id = s.id 
          WHERE o.id = ?
        `, [delivery.order_id]);
        
        if (orderInfo && orderInfo.length > 0) {
          const { buyer_id, shop_name } = orderInfo[0];
          const notificationResult = await createOrderDeliveredNotification(
            buyer_id, 
            delivery.order_id, 
            shop_name || 'Notre boutique'
          );
          
          if (notificationResult.success) {
            console.log(`📱 Notification de livraison créée pour l'acheteur ${buyer_id} - Commande #${delivery.order_id}`);
          } else {
            console.error('❌ Échec de création de notification acheteur:', notificationResult.error);
          }
        } else {
          console.warn(`⚠️ Informations de commande non trouvées pour la commande #${delivery.order_id}`);
        }
      } catch (buyerNotificationError) {
        console.error('❌ Erreur lors de la création de la notification acheteur:', buyerNotificationError);
        // Ne pas faire échouer la livraison pour une erreur de notification
      }
    }

    if (notes !== undefined) {
      updateData.notes = notes;
    }

    // Construire la requête de mise à jour
    const updates = [];
    const values = [];

    Object.keys(updateData).forEach(key => {
      updates.push(`${key} = ?`);
      values.push(updateData[key]);
    });

    values.push(deliveryId);

    const query = `UPDATE deliveries SET ${updates.join(', ')} WHERE id = ?`;
    await pool.query(query, values);

    res.status(200).json({
      message: 'Statut de livraison mis à jour avec succès',
      deliveryId: deliveryId,
      status: status
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du statut de livraison:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Obtenir les détails d'une livraison spécifique
const getDeliveryDetails = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id;
    const { deliveryId } = req.params;

    // ✅ NOUVEAU: Requête modifiée pour supporter shop_id NULL (commandes multi-boutiques)
    const [deliveries] = await pool.query(
      `SELECT d.id, d.status, d.assigned_at, d.picked_up_at, d.delivered_at, d.notes,
              o.id as order_id, o.total, o.shipping_address, o.delivery_code, o.created_at as order_date,
              u.full_name as buyer_name, u.phone_number as buyer_phone, u.email as buyer_email,
              s.name as shop_name, s.phone as shop_phone, s.email as shop_email, s.address as shop_address,
              oi.product_id, oi.quantity, oi.price,
              p.name as product_name, p.image as product_image,
              p.shop_id as product_shop_id,
              ps.name as product_shop_name, ps.address as product_shop_address
       FROM deliveries d
       JOIN orders o ON d.order_id = o.id
       JOIN users u ON o.buyer_id = u.id
       LEFT JOIN shops s ON o.shop_id = s.id
       LEFT JOIN order_items oi ON o.id = oi.order_id
       LEFT JOIN products p ON oi.product_id = p.id
       LEFT JOIN shops ps ON p.shop_id = ps.id
       WHERE d.id = ? AND d.delivery_person_id = ?`,
      [deliveryId, deliveryPersonId]
    );

    if (deliveries.length === 0) {
      return res.status(404).json({ message: 'Livraison non trouvée' });
    }

    // ✅ NOUVEAU: Grouper les items par commande avec support multi-boutiques
    const shopsMap = {};
    const items = deliveries.map(d => {
      if (d.product_id) {
        const item = {
          product_id: d.product_id,
          name: d.product_name,
          quantity: d.quantity,
          price: d.price,
          image: d.product_image,
          shop_id: d.product_shop_id,
          shop_name: d.product_shop_name
        };
        
        // Construire la map des boutiques
        if (d.product_shop_id) {
          if (!shopsMap[d.product_shop_id]) {
            shopsMap[d.product_shop_id] = {
              id: d.product_shop_id,
              name: d.product_shop_name,
              address: d.product_shop_address,
              products: []
            };
          }
          shopsMap[d.product_shop_id].products.push(item);
        }
        
        return item;
      }
      return null;
    }).filter(item => item !== null);
    
    const delivery = {
      id: deliveries[0].id,
      status: deliveries[0].status,
      assigned_at: deliveries[0].assigned_at,
      picked_up_at: deliveries[0].picked_up_at,
      delivered_at: deliveries[0].delivered_at,
      notes: deliveries[0].notes,
      order: {
        id: deliveries[0].order_id,
        total: deliveries[0].total,
        shipping_address: deliveries[0].shipping_address,
        delivery_code: deliveries[0].delivery_code,
        order_date: deliveries[0].order_date,
        buyer: {
          name: deliveries[0].buyer_name,
          phone: deliveries[0].buyer_phone,
          email: deliveries[0].buyer_email
        },
        shop: {
          name: deliveries[0].shop_name || 'Plusieurs boutiques',
          phone: deliveries[0].shop_phone,
          email: deliveries[0].shop_email,
          address: deliveries[0].shop_address
        },
        items: items,
        shops: Object.values(shopsMap), // ✅ NOUVEAU: Liste des boutiques pour multi-boutiques
        productCollections: [] // Structure pour les collectes de produits
      }
    };

    res.status(200).json({
      delivery: delivery
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des détails de livraison:', error);
    res.status(500).json({ message: 'Erreur du serveur' });
  }
};

// Vérifier l'approbation du vendeur pour une livraison
const checkSellerApproval = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id;
    const { deliveryId } = req.params;

    // Vérifier que la livraison appartient au livreur
    const [deliveries] = await pool.query(
      'SELECT id, status FROM deliveries WHERE id = ? AND delivery_person_id = ?',
      [deliveryId, deliveryPersonId]
    );

    if (deliveries.length === 0) {
      return res.status(404).json({ 
        approved: false, 
        message: 'Livraison non trouvée ou non autorisée' 
      });
    }

    const delivery = deliveries[0];

    // Si la livraison est en attente d'approbation, vérifier les collections
    if (delivery.status === 'en_attente_approbation_vendeur') {
      // Vérifier s'il y a des collections en attente d'approbation
      const [pendingCollections] = await pool.query(
        `SELECT COUNT(*) as count 
         FROM delivery_product_collections 
         WHERE delivery_id = ? 
         AND status = 'pending' 
         AND seller_approval_required = true 
         AND seller_approved_at IS NULL`,
        [deliveryId]
      );

      const pendingCount = pendingCollections[0].count;

      if (pendingCount > 0) {
        return res.json({
          approved: false,
          message: `${pendingCount} produit(s) en attente d'approbation du vendeur`,
          pendingCount: pendingCount
        });
      }
    }

    // Vérifier s'il y a des collections rejetées
    const [rejectedCollections] = await pool.query(
      `SELECT COUNT(*) as count
       FROM delivery_product_collections 
       WHERE delivery_id = ? 
       AND status = 'rejected'`,
      [deliveryId]
    );

    const rejectedCount = rejectedCollections[0].count;

    if (rejectedCount > 0) {
      return res.json({
        approved: false,
        message: `${rejectedCount} produit(s) rejeté(s) par le vendeur`,
        rejectedCount: rejectedCount
      });
    }

    // Si toutes les vérifications passent, la livraison est approuvée
    res.json({
      approved: true,
      message: 'Livraison approuvée par le vendeur',
      status: delivery.status
    });

  } catch (error) {
    console.error('Erreur lors de la vérification de l\'approbation:', error);
    res.status(500).json({ 
      approved: false, 
      message: 'Erreur du serveur',
      error: error.message 
    });
  }
};

// Demander l'approbation du vendeur
const requestSellerApproval = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id;
    const { deliveryId } = req.params;
    const { orderId, requestType } = req.body;

    console.log(`📤 Demande d'approbation - Livreur: ${deliveryPersonId}, Livraison: ${deliveryId}`);

    // Vérifier que la livraison appartient au livreur
    const [deliveries] = await pool.query(
      `SELECT d.id, d.status, d.order_id, 
              o.buyer_id, o.shop_id,
              shop.seller_id,
              u.full_name as buyer_name,
              shop.name as shop_name,
              seller.full_name as seller_name,
              seller.email as seller_email
       FROM deliveries d 
       JOIN orders o ON d.order_id = o.id
       JOIN shops shop ON o.shop_id = shop.id
       JOIN users seller ON shop.seller_id = seller.id
       JOIN users u ON o.buyer_id = u.id
       WHERE d.id = ? AND d.delivery_person_id = ?`,
      [deliveryId, deliveryPersonId]
    );

    if (deliveries.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Livraison non trouvée ou non autorisée' 
      });
    }

    const delivery = deliveries[0];
    const sellerId = delivery.seller_id;

    // Créer une notification pour le vendeur
    const notificationMessage = `Le livreur souhaite récupérer la commande #${orderId} de ${delivery.buyer_name} (${delivery.shop_name}). Autorisez-vous la récupération ?`;
    
    await pool.query(`
      INSERT INTO notifications (user_id, message, is_read, created_at)
      VALUES (?, ?, FALSE, NOW())
    `, [sellerId, notificationMessage]);

    // Notifier le vendeur via WebSocket si connecté
    try {
      const { notifyUser, isUserConnected } = require('../services/websocketService');
      
      if (isUserConnected(sellerId)) {
        const notificationSent = notifyUser(sellerId, 'approval-request', {
          deliveryId: deliveryId,
          orderId: orderId,
          buyerName: delivery.buyer_name,
          shopName: delivery.shop_name,
          requestType: requestType,
          message: notificationMessage,
          requiresApproval: true,
          approvalData: {
            deliveryId: deliveryId,
            orderId: orderId,
            buyerName: delivery.buyer_name,
            shopName: delivery.shop_name,
            total: delivery.total || 0
          }
        });
        
        if (notificationSent) {
          console.log(`📱 Notification WebSocket envoyée au vendeur ${sellerId}`);
        } else {
          console.warn(`⚠️ Échec d'envoi de notification WebSocket au vendeur ${sellerId}`);
        }
      } else {
        console.warn(`⚠️ Vendeur ${sellerId} non connecté - notification stockée en base`);
      }
    } catch (websocketError) {
      console.error('Erreur WebSocket:', websocketError);
      // Continuer même si WebSocket échoue
    }

    res.json({
      success: true,
      message: 'Demande d\'approbation envoyée au vendeur',
      data: {
        deliveryId: deliveryId,
        orderId: orderId,
        sellerId: sellerId,
        sellerEmail: delivery.seller_email,
        notificationSent: true
      }
    });

  } catch (error) {
    console.error('Erreur lors de la demande d\'approbation:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur du serveur',
      error: error.message 
    });
  }
};

// Demander l'approbation du vendeur pour une boutique spécifique (commandes multi-boutiques)
const requestShopApproval = async (req, res) => {
  try {
    const deliveryPersonId = req.user.id;
    const { deliveryId } = req.params;
    const { orderId, shopId, requestType } = req.body;

    console.log(`📤 Demande d'approbation boutique - Livreur: ${deliveryPersonId}, Shop: ${shopId}, Livraison: ${deliveryId}`);

    // Vérifier que la livraison appartient au livreur
    const [deliveries] = await pool.query(
      `SELECT d.id, d.status, d.order_id
       FROM deliveries d 
       WHERE d.id = ? AND d.delivery_person_id = ?`,
      [deliveryId, deliveryPersonId]
    );

    if (deliveries.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Livraison non trouvée ou non autorisée' 
      });
    }

    // Récupérer les informations de la boutique spécifique
    const [shopInfo] = await pool.query(
      `SELECT s.id, s.name, s.seller_id, s.address,
              u.full_name as seller_name,
              u.email as seller_email,
              buyer.full_name as buyer_name
       FROM shops s
       JOIN users u ON s.seller_id = u.id
       JOIN orders o ON o.id = ?
       JOIN users buyer ON o.buyer_id = buyer.id
       WHERE s.id = ?`,
      [orderId, shopId]
    );

    if (shopInfo.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Boutique non trouvée' 
      });
    }

    const shop = shopInfo[0];
    const sellerId = shop.seller_id;

    // Récupérer tous les produits de cette boutique dans cette commande
    const [orderProducts] = await pool.query(
      `SELECT oi.product_id, oi.quantity, p.shop_id
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ? AND p.shop_id = ?`,
      [orderId, shopId]
    );

    // Créer ou mettre à jour les entrées dans delivery_product_collections pour chaque produit
    for (const product of orderProducts) {
      // Vérifier si l'entrée existe déjà
      const [existing] = await pool.query(
        `SELECT id, status FROM delivery_product_collections 
         WHERE delivery_id = ? AND product_id = ? AND shop_id = ?`,
        [deliveryId, product.product_id, shopId]
      );

      if (existing.length === 0) {
        // Créer la nouvelle entrée avec statut 'awaiting_approval'
        await pool.query(
          `INSERT INTO delivery_product_collections 
           (delivery_id, product_id, shop_id, status, notes)
           VALUES (?, ?, ?, ?, ?)`,
          [deliveryId, product.product_id, shopId, 'awaiting_approval', 'En attente approbation vendeur']
        );
        console.log(`✅ Entrée créée dans delivery_product_collections pour produit ${product.product_id}`);
      } else {
        // Mettre à jour le statut de 'pending' vers 'awaiting_approval' si nécessaire
        if (existing[0].status === 'pending') {
          await pool.query(
            `UPDATE delivery_product_collections 
             SET status = ?, notes = ?
             WHERE id = ?`,
            ['awaiting_approval', 'Demande d\'approbation envoyée au vendeur', existing[0].id]
          );
          console.log(`✅ Statut mis à jour pour produit ${product.product_id}: pending -> awaiting_approval`);
        } else {
          console.log(`ℹ️  Entrée existante pour produit ${product.product_id} (statut: ${existing[0].status})`);
        }
      }
    }

    // Créer une notification pour le vendeur de cette boutique
    const notificationMessage = `Le livreur souhaite récupérer les produits de la commande #${orderId} pour votre boutique "${shop.name}". Client: ${shop.buyer_name}. Autorisez-vous la récupération ?`;
    
    await pool.query(`
      INSERT INTO notifications (user_id, message, is_read, created_at)
      VALUES (?, ?, FALSE, NOW())
    `, [sellerId, notificationMessage]);

    // Notifier le vendeur via WebSocket si connecté
    try {
      const { notifyUser, isUserConnected } = require('../services/websocketService');
      
      if (isUserConnected(sellerId)) {
        const notificationSent = notifyUser(sellerId, 'approval-request', {
          deliveryId: deliveryId,
          orderId: orderId,
          shopId: shopId,
          shopName: shop.name,
          buyerName: shop.buyer_name,
          requestType: requestType || 'shop_pickup_approval',
          message: notificationMessage,
          requiresApproval: true,
          approvalData: {
            deliveryId: deliveryId,
            orderId: orderId,
            shopId: shopId,
            shopName: shop.name,
            buyerName: shop.buyer_name
          }
        });
        
        if (notificationSent) {
          console.log(`📱 Notification WebSocket envoyée au vendeur ${sellerId} pour la boutique ${shopId}`);
        } else {
          console.warn(`⚠️ Échec d'envoi de notification WebSocket au vendeur ${sellerId}`);
        }
      } else {
        console.warn(`⚠️ Vendeur ${sellerId} non connecté - notification stockée en base`);
      }
    } catch (websocketError) {
      console.error('Erreur WebSocket:', websocketError);
      // Continuer même si WebSocket échoue
    }

    res.json({
      success: true,
      message: 'Demande d\'approbation envoyée au vendeur de la boutique',
      data: {
        deliveryId: deliveryId,
        orderId: orderId,
        shopId: shopId,
        shopName: shop.name,
        sellerId: sellerId,
        sellerEmail: shop.seller_email,
        notificationSent: true
      }
    });

  } catch (error) {
    console.error('Erreur lors de la demande d\'approbation boutique:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur du serveur',
      error: error.message 
    });
  }
};

// Approuver une demande de récupération
const approvePickup = async (req, res) => {
  try {
    const { deliveryId } = req.params;
    const { orderId } = req.body;
    const sellerId = req.user.id;

    // Vérifier que la livraison appartient à une boutique du vendeur
    const [deliveries] = await pool.query(`
      SELECT d.id, d.status, o.shop_id, s.seller_id
      FROM deliveries d
      JOIN orders o ON d.order_id = o.id
      JOIN shops s ON o.shop_id = s.id
      WHERE d.id = ? AND s.seller_id = ?
    `, [deliveryId, sellerId]);

    if (deliveries.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Livraison non trouvée ou vous n\'êtes pas autorisé'
      });
    }

    // Mettre à jour le statut vers 'collecte_en_cours'
    await pool.query(
      'UPDATE deliveries SET status = ?, picked_up_at = NOW() WHERE id = ?',
      ['collecte_en_cours', deliveryId]
    );

    // Notifier le livreur via WebSocket
    try {
      const { notifyDeliveryPersonApproved } = require('../services/websocketService');
      notifyDeliveryPersonApproved(deliveryId, orderId);
    } catch (wsError) {
      console.error('Erreur WebSocket:', wsError);
    }

    res.status(200).json({
      success: true,
      message: 'Demande approuvée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de l\'approbation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
};

// Rejeter une demande de récupération
const rejectPickup = async (req, res) => {
  try {
    const { deliveryId } = req.params;
    const { orderId } = req.body;
    const sellerId = req.user.id;

    // Vérifier que la livraison appartient à une boutique du vendeur
    const [deliveries] = await pool.query(`
      SELECT d.id, d.status, o.shop_id, s.seller_id
      FROM deliveries d
      JOIN orders o ON d.order_id = o.id
      JOIN shops s ON o.shop_id = s.id
      WHERE d.id = ? AND s.seller_id = ?
    `, [deliveryId, sellerId]);

    if (deliveries.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Livraison non trouvée ou vous n\'êtes pas autorisé'
      });
    }

    // Remettre le statut à 'en_attente'
    await pool.query(
      'UPDATE deliveries SET status = ? WHERE id = ?',
      ['en_attente', deliveryId]
    );

    // Notifier le livreur via WebSocket
    try {
      const { notifyDeliveryPersonRejected } = require('../services/websocketService');
      notifyDeliveryPersonRejected(deliveryId, orderId);
    } catch (wsError) {
      console.error('Erreur WebSocket:', wsError);
    }

    res.status(200).json({
      success: true,
      message: 'Demande rejetée'
    });
  } catch (error) {
    console.error('Erreur lors du rejet:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
};

module.exports = {
  getAssignedDeliveries,
  updateDeliveryStatus,
  getDeliveryDetails,
  checkSellerApproval,
  requestSellerApproval,
  requestShopApproval,
  approvePickup,
  rejectPickup
};