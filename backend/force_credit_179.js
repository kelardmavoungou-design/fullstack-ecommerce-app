const pool = require('./config/database');

async function forceCreditOrder179() {
  try {
    console.log('💰 FORÇAGE DU CRÉDIT POUR COMMANDE #179');

    const orderId = 179;

    // Récupérer les informations de la commande
    const [orderInfo] = await pool.query(`
      SELECT o.total, o.shop_id, o.payment_method
      FROM orders o
      WHERE o.id = ?
    `, [orderId]);

    if (orderInfo.length === 0) {
      console.log('❌ Commande non trouvée');
      return;
    }

    const order = orderInfo[0];
    console.log(`📋 Commande trouvée: ${order.total} FCFA, paiement: ${order.payment_method}`);

    // Récupérer tous les vendeurs impliqués dans cette commande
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
        console.log(`\n🎯 Crédit du vendeur ${sellerId} de ${amountToCredit} FCFA`);

        // Vérifier si le vendeur a un wallet
        const [existingWallet] = await pool.query(
          'SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?',
          [sellerId]
        );

        let currentBalance = 0;
        let currentAvailable = 0;

        if (existingWallet.length > 0) {
          currentBalance = parseFloat(existingWallet[0].balance || 0);
          currentAvailable = parseFloat(existingWallet[0].available_balance || 0);
          console.log(`   💵 Solde actuel: ${currentBalance} FCFA`);

          // Mettre à jour le wallet existant
          const newBalance = currentBalance + amountToCredit;
          const newAvailable = currentAvailable + amountToCredit;

          await pool.query(
            `UPDATE wallet_balances
             SET balance = ?,
                 available_balance = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE user_id = ?`,
            [newBalance, newAvailable, sellerId]
          );
          console.log(`   ✅ Wallet mis à jour: ${newBalance} FCFA`);
        } else {
          // Créer un nouveau wallet
          console.log(`   🆕 Création d'un nouveau wallet`);
          await pool.query(
            `INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency)
             VALUES (?, ?, ?, 0, 'XAF')`,
            [sellerId, amountToCredit, amountToCredit]
          );
          currentBalance = amountToCredit;
        }

        // Enregistrer la transaction
        const referenceId = `MANUAL_DELIVERY_CREDIT_${orderId}_SELLER_${sellerId}_${Date.now()}`;
        const balanceAfter = currentBalance + amountToCredit;

        await pool.query(
          `INSERT INTO wallet_transactions
           (user_id, transaction_type, amount, balance_after, description, reference_id, status, payment_method, metadata)
           VALUES (?, 'credit', ?, ?, ?, ?, 'completed', 'cash_on_delivery', ?)`,
          [
            sellerId,
            amountToCredit,
            balanceAfter,
            `Crédit manuel - Livraison commande #${orderId} (cash_on_delivery)`,
            referenceId,
            JSON.stringify({
              order_id: orderId,
              delivery_completed: true,
              payment_method: order.payment_method,
              credited_amount: amountToCredit,
              credit_type: 'manual_delivery_credit',
              forced_credit: true
            })
          ]
        );

        console.log(`✅ Transaction enregistrée: ${referenceId}`);
        console.log(`🎉 Vendeur ${sellerId} crédité de ${amountToCredit} FCFA pour livraison commande #${orderId}`);
      }
    }

    console.log(`\n🎊 CRÉDIT MANUEL TERMINÉ POUR COMMANDE #${orderId}`);

  } catch (error) {
    console.error('❌ Erreur lors du crédit manuel:', error);
  } finally {
    process.exit(0);
  }
}

forceCreditOrder179();