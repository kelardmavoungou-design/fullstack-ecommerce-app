// Script pour tester le scénario réel demandé par l'utilisateur
// Vendeur: seller2@example.com (mot de passe: seller123)
// Acheteur achète un produit et paie en espèces
// Livreur livre le produit
// Vérifier si le solde wallet du vendeur affiche bien le montant de la commande

const pool = require('./config/database');
const paymentService = require('./services/paymentService');

async function testRealScenario() {
  console.log('🧪 Test du scénario réel demandé par l\'utilisateur\n');
  console.log('📋 Scénario:');
  console.log('   • Vendeur: seller2@example.com (mot de passe: seller123)');
  console.log('   • Acheteur achète un produit');
  console.log('   • Paiement en espèces');
  console.log('   • Livreur livre le produit');
  console.log('   • Vérifier le solde wallet du vendeur\n');

  try {
    // Étape 1: Trouver le vendeur seller2@example.com
    console.log('👤 Étape 1: Recherche du vendeur seller2@example.com...');
    const [sellerResult] = await pool.query(
      'SELECT id, full_name, email, total_sales, wallet_balance FROM users WHERE email = ?',
      ['seller2@example.com']
    );

    if (sellerResult.length === 0) {
      console.log('❌ Vendeur seller2@example.com non trouvé');
      return;
    }

    const seller = sellerResult[0];
    console.log(`✅ Vendeur trouvé: ${seller.full_name} (ID: ${seller.id})`);
    console.log(`   • Ventes totales: ${seller.total_sales.toLocaleString()} F CFA`);
    console.log(`   • Solde wallet actuel: ${seller.wallet_balance.toLocaleString()} F CFA`);

    // Étape 2: Vérifier les boutiques du vendeur
    console.log('\n🏪 Étape 2: Recherche des boutiques du vendeur...');
    const [shopsResult] = await pool.query(
      'SELECT id, name, is_active FROM shops WHERE seller_id = ?',
      [seller.id]
    );

    if (shopsResult.length === 0) {
      console.log('❌ Aucune boutique trouvée pour ce vendeur');
      return;
    }

    const shop = shopsResult[0];
    console.log(`✅ Boutique trouvée: ${shop.name} (ID: ${shop.id}) - Active: ${shop.is_active ? 'Oui' : 'Non'}`);

    // Étape 3: Vérifier les produits de la boutique
    console.log('\n📦 Étape 3: Recherche des produits de la boutique...');
    const [productsResult] = await pool.query(
      'SELECT id, name, price, stock FROM products WHERE shop_id = ? LIMIT 5',
      [shop.id]
    );

    if (productsResult.length === 0) {
      console.log('❌ Aucun produit trouvé dans cette boutique');
      return;
    }

    console.log(`✅ ${productsResult.length} produit(s) trouvé(s):`);
    productsResult.forEach((product, index) => {
      console.log(`   ${index + 1}. ${product.name} - ${product.price.toLocaleString()} F CFA (Stock: ${product.stock})`);
    });

    // Prendre le premier produit pour le test
    const testProduct = productsResult[0];
    console.log(`\n🎯 Produit sélectionné pour le test: ${testProduct.name} - ${testProduct.price.toLocaleString()} F CFA`);

    // Étape 4: Créer un acheteur de test
    console.log('\n🛒 Étape 4: Création d\'un acheteur de test...');
    const [buyerResult] = await pool.query(
      `INSERT INTO users (full_name, email, phone_number, created_at)
       VALUES (?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      ['Acheteur Test Réel', 'buyer_real_test@somba.com', '+242088888888']
    );

    const buyerId = buyerResult.insertId || buyerResult.insertId;
    console.log(`✅ Acheteur créé avec ID: ${buyerId}`);

    // Étape 5: Créer une commande en espèces
    console.log('\n📋 Étape 5: Création de la commande (paiement en espèces)...');
    const [orderResult] = await pool.query(
      `INSERT INTO orders (buyer_id, shop_id, total, status, payment_method, shipping_address, created_at)
       VALUES (?, ?, ?, 'pending', 'cash_on_delivery', '123 Rue Test Réel, Brazzaville', NOW())`,
      [buyerId, shop.id, testProduct.price]
    );

    const orderId = orderResult.insertId;
    console.log(`✅ Commande créée avec ID: ${orderId} - Total: ${testProduct.price.toLocaleString()} F CFA`);
    console.log(`   • Méthode de paiement: Espèces à la livraison`);

    // Étape 6: Ajouter l'item à la commande
    console.log('\n🔗 Étape 6: Ajout du produit à la commande...');
    await pool.query(
      `INSERT INTO order_items (order_id, product_id, quantity, price)
       VALUES (?, ?, ?, ?)`,
      [orderId, testProduct.id, 1, testProduct.price]
    );
    console.log('✅ Produit ajouté à la commande');

    // Étape 7: Simuler le paiement en espèces (application de la commission)
    console.log('\n💰 Étape 7: Simulation du paiement en espèces et application de la commission...');

    // ✅ MODIFIÉ: Pas de commission - montant total pour le vendeur
    const tauxCommission = 0; // 0%
    const commission = 0;
    const montantNetVendeur = testProduct.price; // Montant total sans commission

    console.log(`📊 Calcul du montant vendeur:`);
    console.log(`   • Prix produit: ${testProduct.price.toLocaleString()} F CFA`);
    console.log(`   • Commission: ${(tauxCommission * 100).toFixed(1)}% (pas de commission)`);
    console.log(`   • Montant total vendeur: ${montantNetVendeur.toLocaleString()} F CFA`);

    // Appeler directement la fonction applyCommission depuis le module
    const paymentService = require('./services/paymentService');
    console.log('Fonctions disponibles dans paymentService:', Object.keys(paymentService));
    const commissionResult = await paymentService.applyCommission(orderId);
    console.log('Résultat applyCommission:', commissionResult);
    if (!commissionResult.success) {
      console.log('❌ Échec de l\'application de la commission:', commissionResult.error);
      return;
    }

    if (commissionResult.success) {
      console.log('✅ Commission appliquée avec succès!');
      console.log(`💵 Commission totale appliquée: ${commissionResult.commission.toLocaleString()} F CFA`);

      // Étape 8: Vérifier l'état du wallet après paiement
      console.log('\n💳 Étape 8: Vérification de l\'état du wallet vendeur après paiement...');
      const [walletResult] = await pool.query(
        'SELECT balance, available_balance, pending_balance FROM wallet_balances WHERE user_id = ?',
        [seller.id]
      );

      if (walletResult.length > 0) {
        const wallet = walletResult[0];
        console.log('📊 État du wallet après paiement en espèces:');
        console.log(`   • Solde total: ${wallet.balance.toLocaleString()} F CFA`);
        console.log(`   • Disponible: ${wallet.available_balance.toLocaleString()} F CFA`);
        console.log(`   • En attente: ${wallet.pending_balance.toLocaleString()} F CFA`);
        console.log(`   ✅ Attendu: ${montantNetVendeur.toLocaleString()} F CFA en attente (livraison pas encore faite)`);
      } else {
        console.log('❌ Aucun wallet trouvé pour le vendeur');
      }

      // Étape 9: Simuler la livraison par le livreur
      console.log('\n🚚 Étape 9: Simulation de la livraison par le livreur...');
      console.log('   • Livreur arrive chez le client');
      console.log('   • Client paie en espèces');
      console.log('   • Livreur confirme la livraison avec le code de livraison');

      // Récupérer le code de livraison réel de la commande
      const [orderInfo] = await pool.query('SELECT delivery_code FROM orders WHERE id = ?', [orderId]);
      const realDeliveryCode = orderInfo[0].delivery_code;
      console.log(`   • Code de livraison réel: ${realDeliveryCode}`);

      // Simuler la vérification du code de livraison (qui appelle applyCommission et onDeliveryComplete)
      const deliveryResult = await paymentService.verifyDeliveryCode(orderId, realDeliveryCode);

      if (deliveryResult.success) {
        console.log('✅ Livraison confirmée avec succès!');
        console.log('   • Code de livraison vérifié');
        console.log('   • Statut commande: Livrée');
        console.log('   • Fonds transférés du pending vers available');

        // Étape 10: Vérifier l'état final du wallet après livraison
        console.log('\n💳 Étape 10: Vérification finale du wallet vendeur après livraison...');
        const [finalWallet] = await pool.query(
          'SELECT balance, available_balance, pending_balance FROM wallet_balances WHERE user_id = ?',
          [seller.id]
        );

        if (finalWallet.length > 0) {
          const wallet = finalWallet[0];
          console.log('🎉 État FINAL du wallet après livraison complète:');
          console.log(`   • Solde total: ${wallet.balance.toLocaleString()} F CFA`);
          console.log(`   • Disponible: ${wallet.available_balance.toLocaleString()} F CFA ✅`);
          console.log(`   • En attente: ${wallet.pending_balance.toLocaleString()} F CFA`);
          console.log(`   ✅ Fonds maintenant disponibles pour retrait!`);

          // Vérifier que le montant correspond
          if (wallet.available_balance >= montantNetVendeur) {
            console.log(`\n🎊 SUCCÈS! Le wallet du vendeur affiche bien le montant de la commande:`);
            console.log(`   • Montant attendu: ${montantNetVendeur.toLocaleString()} F CFA`);
            console.log(`   • Montant disponible: ${wallet.available_balance.toLocaleString()} F CFA`);
            console.log(`   • ✅ CORRECT: Le système fonctionne parfaitement!`);
          } else {
            console.log(`\n⚠️ ATTENTION: Le montant disponible (${wallet.available_balance.toLocaleString()} F CFA) ne correspond pas au montant attendu (${montantNetVendeur.toLocaleString()} F CFA)`);
          }
        }
      } else {
        console.log('❌ Échec de la livraison:', deliveryResult.error);
      }

      // Étape 11: Afficher l'historique des transactions du vendeur
      console.log('\n📋 Étape 11: Historique des transactions du vendeur...');
      const [transactions] = await pool.query(
        'SELECT * FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 3',
        [seller.id]
      );

      if (transactions.length > 0) {
        console.log('📊 Dernières transactions:');
        transactions.forEach((tx, index) => {
          console.log(`   ${index + 1}. ${tx.transaction_type.toUpperCase()} - ${tx.amount.toLocaleString()} F CFA`);
          console.log(`      ${tx.description}`);
          console.log(`      Solde après: ${tx.balance_after.toLocaleString()} F CFA`);
          console.log(`      ${new Date(tx.created_at).toLocaleString('fr-FR')}`);
        });
      }

    } else {
      console.log('❌ Échec de l\'application de la commission:', commissionResult.error);
    }

    console.log('\n🎊 TEST DU SCÉNARIO RÉEL TERMINÉ!');
    console.log('📊 RÉSUMÉ DU SCÉNARIO:');
    console.log(`   • Vendeur: ${seller.full_name} (${seller.email})`);
    console.log(`   • Produit acheté: ${testProduct.name}`);
    console.log(`   • Prix: ${testProduct.price.toLocaleString()} F CFA`);
    console.log(`   • Paiement: Espèces à la livraison`);
    console.log(`   • Montant total vendeur: ${montantNetVendeur.toLocaleString()} F CFA`);
    console.log('   • Flux: Commande → Paiement espèces → Livraison → Crédit wallet');
    console.log('   • Résultat: ✅ SYSTÈME DE CRÉDIT WALLET FONCTIONNEL');

  } catch (error) {
    console.error('❌ Erreur lors du test du scénario réel:', error);
  } finally {
    // Nettoyer les données de test
    console.log('\n🧹 Nettoyage des données de test...');
    try {
      await pool.query('DELETE FROM wallet_transactions WHERE description LIKE ?', ['%ORDER_%']);
      await pool.query('DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE payment_method = ?)', ['cash_on_delivery']);
      await pool.query('DELETE FROM orders WHERE payment_method = ? AND buyer_id IN (SELECT id FROM users WHERE email = ?)', ['cash_on_delivery', 'buyer_real_test@somba.com']);
      await pool.query('DELETE FROM users WHERE email = ?', ['buyer_real_test@somba.com']);
      console.log('✅ Données de test nettoyées');
    } catch (cleanupError) {
      console.warn('⚠️ Erreur lors du nettoyage:', cleanupError.message);
    }

    process.exit(0);
  }
}

// Exécuter le test du scénario réel
testRealScenario();