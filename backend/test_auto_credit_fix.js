const pool = require('./config/database');

async function testAutoCreditFix() {
  try {
    console.log('🧪 TEST DU SYSTÈME CRÉDIT AUTOMATIQUE APRÈS CORRECTION');

    // 1. Créer une commande de test
    console.log('\n📝 Création d\'une commande de test...');

    // D'abord, récupérer un acheteur et un vendeur existants
    const [buyers] = await pool.query('SELECT id, full_name FROM users WHERE role_id = 1 LIMIT 1');
    const [sellers] = await pool.query('SELECT u.id, u.full_name FROM users u JOIN shops s ON u.id = s.seller_id LIMIT 1');

    if (buyers.length === 0 || sellers.length === 0) {
      console.log('❌ Pas assez d\'utilisateurs de test');
      return;
    }

    const buyer = buyers[0];
    const seller = sellers[0];

    console.log(`👤 Acheteur: ${buyer.full_name} (ID: ${buyer.id})`);
    console.log(`🏪 Vendeur: ${seller.full_name} (ID: ${seller.id})`);

    // Récupérer une boutique du vendeur
    const [shops] = await pool.query('SELECT id, name FROM shops WHERE seller_id = ? LIMIT 1', [seller.id]);
    if (shops.length === 0) {
      console.log('❌ Aucune boutique trouvée pour ce vendeur');
      return;
    }

    const shop = shops[0];
    console.log(`🏪 Boutique: ${shop.name} (ID: ${shop.id})`);

    // Récupérer un produit de cette boutique
    const [products] = await pool.query('SELECT id, name, price FROM products WHERE shop_id = ? LIMIT 1', [shop.id]);
    if (products.length === 0) {
      console.log('❌ Aucun produit trouvé dans cette boutique');
      return;
    }

    const product = products[0];
    console.log(`📦 Produit: ${product.name} - ${product.price} FCFA (ID: ${product.id})`);

    // Créer une commande de test
    const testOrderId = `TEST_${Date.now()}`;
    const deliveryCode = '123456'; // Code simple pour le test

    const [orderResult] = await pool.query(`
      INSERT INTO orders (buyer_id, shop_id, total, status, payment_method, delivery_code, created_at)
      VALUES (?, ?, ?, 'pending', 'cash_on_delivery', ?, NOW())
    `, [buyer.id, shop.id, product.price, deliveryCode]);

    const orderId = orderResult.insertId;
    console.log(`✅ Commande créée: #${orderId}`);

    // Ajouter l'item à la commande
    await pool.query(`
      INSERT INTO order_items (order_id, product_id, quantity, price)
      VALUES (?, ?, 1, ?)
    `, [orderId, product.id, product.price]);

    console.log(`✅ Item ajouté à la commande`);

    // Créer une livraison pour cette commande
    const [deliveryResult] = await pool.query(`
      INSERT INTO deliveries (order_id, delivery_person_id, status, assigned_at)
      VALUES (?, 1, 'en_route', NOW())
    `, [orderId]);

    const deliveryId = deliveryResult.insertId;
    console.log(`✅ Livraison créée: #${deliveryId}`);

    // 2. Simuler la vérification du code de livraison (qui déclenche maintenant l'auto-crédit)
    console.log('\n🚚 Simulation de la vérification du code de livraison...');

    // Appeler la fonction verifyDeliveryCode
    const { verifyDeliveryCode } = require('./services/paymentService');
    const result = await verifyDeliveryCode(orderId, deliveryCode);

    if (result.success) {
      console.log('✅ Vérification du code de livraison réussie');
    } else {
      console.log('❌ Échec de la vérification:', result.error);
      return;
    }

    // 3. Vérifier que l'auto-crédit a fonctionné
    console.log('\n💰 Vérification de l\'auto-crédit...');

    // Vérifier le wallet du vendeur
    const [wallets] = await pool.query(
      'SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?',
      [seller.id]
    );

    if (wallets.length === 0) {
      console.log('❌ Aucun wallet trouvé pour le vendeur');
      return;
    }

    const wallet = wallets[0];
    console.log(`💵 Solde du vendeur: ${wallet.balance} FCFA`);
    console.log(`💵 Solde disponible: ${wallet.available_balance} FCFA`);

    // Vérifier les transactions récentes
    const [transactions] = await pool.query(`
      SELECT id, transaction_type, amount, description, created_at
      FROM wallet_transactions
      WHERE user_id = ? AND description LIKE ?
      ORDER BY created_at DESC LIMIT 5
    `, [seller.id, `%#${orderId}%`]);

    console.log(`📊 Transactions liées à la commande #${orderId}:`);
    if (transactions.length === 0) {
      console.log('❌ AUCUNE TRANSACTION TROUVÉE - L\'AUTO-CRÉDIT A ÉCHOUÉ!');
    } else {
      transactions.forEach(tx => {
        console.log(`   ✅ ${tx.transaction_type}: ${tx.amount} FCFA - ${tx.description}`);
      });
      console.log('🎉 AUTO-CRÉDIT RÉUSSI!');
    }

    // 4. Nettoyer les données de test
    console.log('\n🧹 Nettoyage des données de test...');

    await pool.query('DELETE FROM wallet_transactions WHERE description LIKE ?', [`%#${orderId}%`]);
    await pool.query('DELETE FROM deliveries WHERE order_id = ?', [orderId]);
    await pool.query('DELETE FROM order_items WHERE order_id = ?', [orderId]);
    await pool.query('DELETE FROM orders WHERE id = ?', [orderId]);

    console.log('✅ Données de test nettoyées');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  } finally {
    process.exit(0);
  }
}

testAutoCreditFix();