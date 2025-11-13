const pool = require('./config/database');

async function checkOrder179() {
  try {
    console.log('🔍 VÉRIFICATION COMMANDE #179');

    // 1. Vérifier les informations de base de la commande
    console.log('\n📋 Informations de la commande:');
    const [orders] = await pool.query(`
      SELECT o.id, o.total, o.status, o.is_delivered, o.payment_method, o.created_at,
             o.shop_id, o.delivery_code,
             u.full_name as buyer_name, u.email as buyer_email,
             s.name as shop_name
      FROM orders o
      JOIN users u ON o.buyer_id = u.id
      LEFT JOIN shops s ON o.shop_id = s.id
      WHERE o.id = 179
    `);

    if (orders.length === 0) {
      console.log('❌ Commande #179 non trouvée');
      return;
    }

    const order = orders[0];
    console.log(`   ID: ${order.id}`);
    console.log(`   Total: ${order.total} FCFA`);
    console.log(`   Statut: ${order.status}`);
    console.log(`   Livrée: ${order.is_delivered ? 'Oui' : 'Non'}`);
    console.log(`   Paiement: ${order.payment_method}`);
    console.log(`   Date: ${order.created_at}`);
    console.log(`   Acheteur: ${order.buyer_name} (${order.buyer_email})`);
    console.log(`   Boutique: ${order.shop_name || 'Multi-boutiques'}`);

    // 2. Vérifier la livraison
    console.log('\n🚚 Informations de livraison:');
    const [deliveries] = await pool.query(`
      SELECT d.id, d.status, d.delivered_at, d.delivery_person_id,
             dp.full_name as delivery_person_name
      FROM deliveries d
      LEFT JOIN users dp ON d.delivery_person_id = dp.id
      WHERE d.order_id = 179
    `);

    if (deliveries.length === 0) {
      console.log('❌ Aucune livraison trouvée pour cette commande');
    } else {
      const delivery = deliveries[0];
      console.log(`   ID livraison: ${delivery.id}`);
      console.log(`   Statut: ${delivery.status}`);
      console.log(`   Date livraison: ${delivery.delivered_at || 'Non livrée'}`);
      console.log(`   Livreur: ${delivery.delivery_person_name || 'Non assigné'}`);
    }

    // 3. Vérifier les items de la commande
    console.log('\n🛒 Items de la commande:');
    const [orderItems] = await pool.query(`
      SELECT oi.product_id, oi.quantity, oi.price,
             p.name as product_name, p.shop_id,
             s.name as shop_name, s.seller_id,
             seller.full_name as seller_name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      JOIN users seller ON s.seller_id = seller.id
      WHERE oi.order_id = 179
    `);

    console.log(`   Nombre d'items: ${orderItems.length}`);
    const sellers = {};
    let totalCalculated = 0;

    orderItems.forEach(item => {
      const itemTotal = item.price * item.quantity;
      totalCalculated += itemTotal;
      console.log(`   - ${item.product_name}: ${item.quantity} x ${item.price} = ${itemTotal} FCFA (${item.shop_name})`);

      if (!sellers[item.seller_id]) {
        sellers[item.seller_id] = {
          seller_id: item.seller_id,
          seller_name: item.seller_name,
          shop_name: item.shop_name,
          amount: 0
        };
      }
      sellers[item.seller_id].amount += itemTotal;
    });

    console.log(`   Total calculé: ${totalCalculated} FCFA`);

    // 4. Vérifier les wallets des vendeurs
    console.log('\n💰 Vérification des wallets vendeurs:');
    for (const sellerId in sellers) {
      const seller = sellers[sellerId];
      console.log(`\n🏪 Vendeur: ${seller.seller_name} (Boutique: ${seller.shop_name})`);
      console.log(`   Montant à créditer: ${seller.amount} FCFA`);

      // Vérifier le wallet
      const [wallets] = await pool.query(
        'SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?',
        [sellerId]
      );

      if (wallets.length === 0) {
        console.log('   ❌ Aucun wallet trouvé');
      } else {
        const wallet = wallets[0];
        console.log(`   💵 Solde actuel: ${wallet.balance} FCFA`);
        console.log(`   💵 Solde disponible: ${wallet.available_balance} FCFA`);
      }

      // Vérifier les transactions liées à cette commande
      const [transactions] = await pool.query(`
        SELECT id, transaction_type, amount, balance_after, description, created_at, status
        FROM wallet_transactions
        WHERE user_id = ? AND (description LIKE ? OR reference_id LIKE ?)
        ORDER BY created_at DESC
      `, [sellerId, `%#179%`, `%DELIVERY_CREDIT_179%`]);

      console.log(`   📊 Transactions liées: ${transactions.length}`);
      transactions.forEach(tx => {
        console.log(`      - ${tx.transaction_type}: ${tx.amount} FCFA (${tx.status}) - ${tx.description}`);
      });
    }

    // 5. Vérifier si le crédit automatique a été tenté
    console.log('\n🔍 Vérification du crédit automatique:');
    if (order.is_delivered && deliveries.length > 0 && deliveries[0].status === 'livré') {
      console.log('✅ Commande marquée comme livrée');

      // Vérifier les logs de transaction pour cette commande
      const [allTransactions] = await pool.query(`
        SELECT wt.id, wt.user_id, wt.transaction_type, wt.amount, wt.description, wt.reference_id, wt.status, wt.created_at,
               u.full_name as seller_name
        FROM wallet_transactions wt
        JOIN users u ON wt.user_id = u.id
        WHERE wt.reference_id LIKE ?
        ORDER BY wt.created_at DESC
      `, [`%DELIVERY_CREDIT_179%`]);

      if (allTransactions.length === 0) {
        console.log('❌ AUCUNE TRANSACTION DE CRÉDIT TROUVÉE - Le crédit automatique a échoué!');
      } else {
        console.log('✅ Transactions de crédit trouvées:');
        allTransactions.forEach(tx => {
          console.log(`   - ${tx.seller_name}: ${tx.amount} FCFA (${tx.status}) - ${tx.created_at}`);
        });
      }
    } else {
      console.log('❌ Commande non livrée ou livraison incomplète');
    }

  } catch (error) {
    console.error('Erreur lors de la vérification:', error);
  } finally {
    process.exit(0);
  }
}

checkOrder179();