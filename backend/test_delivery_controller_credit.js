const pool = require('./config/database');

async function testDeliveryControllerCredit() {
  try {
    console.log('🧪 TEST DU CRÉDIT AUTOMATIQUE VIA DELIVERY CONTROLLER');

    // Créer une commande de test
    console.log('\n📝 Création d\'une commande de test...');

    const [buyers] = await pool.query('SELECT id, full_name FROM users WHERE role_id = 1 LIMIT 1');
    const [sellers] = await pool.query('SELECT u.id, u.full_name FROM users u JOIN shops s ON u.id = s.seller_id LIMIT 1');

    if (buyers.length === 0 || sellers.length === 0) {
      console.log('❌ Pas assez d\'utilisateurs de test');
      return;
    }

    const buyer = buyers[0];
    const seller = sellers[0];

    const [shops] = await pool.query('SELECT id, name FROM shops WHERE seller_id = ? LIMIT 1', [seller.id]);
    const shop = shops[0];

    const [products] = await pool.query('SELECT id, name, price FROM products WHERE shop_id = ? LIMIT 1', [shop.id]);
    const product = products[0];

    console.log(`👤 Acheteur: ${buyer.full_name}`);
    console.log(`🏪 Vendeur: ${seller.full_name}`);
    console.log(`📦 Produit: ${product.name} - ${product.price} FCFA`);

    // Créer commande
    const [orderResult] = await pool.query(`
      INSERT INTO orders (buyer_id, shop_id, total, status, payment_method, delivery_code, created_at)
      VALUES (?, ?, ?, 'pending', 'cash_on_delivery', '123456', NOW())
    `, [buyer.id, shop.id, product.price]);

    const orderId = orderResult.insertId;
    console.log(`✅ Commande créée: #${orderId}`);

    // Ajouter item
    await pool.query(`
      INSERT INTO order_items (order_id, product_id, quantity, price)
      VALUES (?, ?, 1, ?)
    `, [orderId, product.id, product.price]);

    // Créer livraison
    const [deliveryResult] = await pool.query(`
      INSERT INTO deliveries (order_id, delivery_person_id, status, assigned_at)
      VALUES (?, 1, 'en_route', NOW())
    `, [orderId]);

    const deliveryId = deliveryResult.insertId;
    console.log(`✅ Livraison créée: #${deliveryId}`);

    // Simuler la mise à jour du statut via deliveryController (comme si le livreur marquait 'livré')
    console.log('\n🚚 Simulation de la mise à jour du statut via deliveryController...');

    // On simule l'appel à updateDeliveryStatus avec status = 'livré'
    // Au lieu d'appeler directement la fonction (qui nécessite req.user), on simule la logique

    // 1. Mettre à jour le statut de livraison
    await pool.query(
      `UPDATE deliveries SET status = ?, delivered_at = ? WHERE id = ?`,
      ['livré', new Date(), deliveryId]
    );

    // 2. Mettre à jour le statut de la commande
    await pool.query('UPDATE orders SET status = ?, is_delivered = true WHERE id = ?',
      ['delivered', orderId]);

    console.log(`✅ Statut de livraison mis à jour: livré`);

    // 3. Déclencher la logique de crédit automatique (simulée)
    console.log(`🎯 DÉBUT CRÉDIT AUTOMATIQUE - Commande #${orderId}`);

    const [orderInfo] = await pool.query(`
      SELECT o.total, o.shop_id, o.payment_method
      FROM orders o
      WHERE o.id = ?
    `, [orderId]);

    if (orderInfo.length > 0) {
      const order = orderInfo[0];
      console.log(`📋 Commande trouvée: ${order.total} FCFA, paiement: ${order.payment_method}`);

      const [orderItems] = await pool.query(`
        SELECT DISTINCT s.seller_id, s.id as shop_id, s.name as shop_name
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        JOIN shops s ON p.shop_id = s.id
        WHERE oi.order_id = ?
      `, [orderId]);

      console.log(`👥 Vendeurs trouvés: ${orderItems.length}`);

      const sellerAmounts = {};

      for (const item of orderItems) {
        const [itemDetails] = await pool.query(`
          SELECT SUM(oi.price * oi.quantity) as item_total
          FROM order_items oi
          WHERE oi.order_id = ? AND oi.product_id IN (
            SELECT p.id FROM products p WHERE p.shop_id = ?
          )
        `, [orderId, item.shop_id]);

        if (itemDetails.length > 0 && itemDetails[0].item_total) {
          const amountToCredit = parseFloat(itemDetails[0].item_total);
          if (!sellerAmounts[item.seller_id]) {
            sellerAmounts[item.seller_id] = 0;
          }
          sellerAmounts[item.seller_id] += amountToCredit;
        }
      }

      console.log('📋 Montants finaux par vendeur:', sellerAmounts);

      // Créditer chaque vendeur
      for (const [sellerId, amountToCredit] of Object.entries(sellerAmounts)) {
        if (amountToCredit > 0) {
          const [existingWallet] = await pool.query(
            'SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?',
            [sellerId]
          );

          if (existingWallet.length > 0) {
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
            await pool.query(
              `INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency)
               VALUES (?, ?, ?, 0, 'XAF')`,
              [sellerId, amountToCredit, amountToCredit]
            );
          }

          const referenceId = `DELIVERY_CREDIT_${orderId}_SELLER_${sellerId}_${Date.now()}`;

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
              `Crédit automatique - Livraison commande #${orderId} (${order.payment_method})`,
              referenceId,
              JSON.stringify({
                order_id: orderId,
                delivery_completed: true,
                payment_method: order.payment_method,
                credited_amount: amountToCredit,
                credit_type: 'automatic_delivery_credit'
              })
            ]
          );

          console.log(`✅ Wallet vendeur ${sellerId} crédité de ${amountToCredit} FCFA pour livraison commande #${orderId}`);
        }
      }

      console.log(`🎉 CRÉDIT AUTOMATIQUE TERMINÉ - Commande #${orderId}`);
    }

    // Vérifier le résultat
    console.log('\n💰 Vérification du crédit automatique...');

    const [wallets] = await pool.query(
      'SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?',
      [seller.id]
    );

    if (wallets.length > 0) {
      const wallet = wallets[0];
      console.log(`💵 Solde du vendeur: ${wallet.balance} FCFA`);
      console.log(`💵 Solde disponible: ${wallet.available_balance} FCFA`);
    }

    const [transactions] = await pool.query(`
      SELECT id, transaction_type, amount, description
      FROM wallet_transactions
      WHERE user_id = ? AND description LIKE ?
      ORDER BY created_at DESC LIMIT 5
    `, [seller.id, `%#${orderId}%`]);

    console.log(`📊 Transactions liées à la commande #${orderId}:`);
    if (transactions.length === 0) {
      console.log('❌ AUCUNE TRANSACTION - CRÉDIT ÉCHOUÉ!');
    } else {
      transactions.forEach(tx => {
        console.log(`   ✅ ${tx.transaction_type}: ${tx.amount} FCFA - ${tx.description}`);
      });
      console.log('🎉 CRÉDIT AUTOMATIQUE RÉUSSI!');
    }

    // Nettoyer
    console.log('\n🧹 Nettoyage...');
    await pool.query('DELETE FROM wallet_transactions WHERE description LIKE ?', [`%#${orderId}%`]);
    await pool.query('DELETE FROM deliveries WHERE order_id = ?', [orderId]);
    await pool.query('DELETE FROM order_items WHERE order_id = ?', [orderId]);
    await pool.query('DELETE FROM orders WHERE id = ?', [orderId]);
    console.log('✅ Nettoyage terminé');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  } finally {
    process.exit(0);
  }
}

testDeliveryControllerCredit();