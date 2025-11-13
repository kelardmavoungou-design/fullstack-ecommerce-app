/**
 * Script de test pour les commandes multi-boutiques
 * Ce script simule la création d'une commande avec des produits de plusieurs boutiques
 */

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sombango',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function testMultiShopOrder() {
  console.log('🧪 Test des commandes multi-boutiques\n');
  
  try {
    // 1. Récupérer un acheteur de test
    console.log('1️⃣ Récupération d\'un acheteur...');
    const [buyers] = await pool.query('SELECT id, full_name FROM users WHERE role_id = 3 LIMIT 1');
    
    if (buyers.length === 0) {
      console.error('❌ Aucun acheteur trouvé. Créez d\'abord un compte acheteur.');
      return;
    }
    
    const buyer = buyers[0];
    console.log(`   ✅ Acheteur: ${buyer.full_name} (ID: ${buyer.id})\n`);
    
    // 2. Récupérer plusieurs boutiques avec des produits
    console.log('2️⃣ Récupération des boutiques avec produits...');
    const [shops] = await pool.query(`
      SELECT s.id, s.name, COUNT(p.id) as product_count
      FROM shops s
      JOIN products p ON p.shop_id = s.id
      WHERE s.is_active = 1
      GROUP BY s.id
      HAVING product_count > 0
      LIMIT 3
    `);
    
    if (shops.length < 2) {
      console.error('❌ Il faut au moins 2 boutiques avec des produits.');
      return;
    }
    
    console.log(`   ✅ ${shops.length} boutiques trouvées:`);
    shops.forEach(shop => {
      console.log(`      - ${shop.name} (${shop.product_count} produits)`);
    });
    console.log('');
    
    // 3. Récupérer un produit de chaque boutique
    console.log('3️⃣ Sélection d\'un produit par boutique...');
    const selectedProducts = [];
    
    for (const shop of shops) {
      const [products] = await pool.query(
        'SELECT id, name, price FROM products WHERE shop_id = ? LIMIT 1',
        [shop.id]
      );
      
      if (products.length > 0) {
        selectedProducts.push({
          ...products[0],
          shop_id: shop.id,
          shop_name: shop.name,
          quantity: Math.floor(Math.random() * 3) + 1 // 1 à 3 unités
        });
        console.log(`   ✅ ${shop.name}: ${products[0].name} x${selectedProducts[selectedProducts.length-1].quantity} (${products[0].price} FCFA)`);
      }
    }
    console.log('');
    
    // 4. Créer un panier temporaire
    console.log('4️⃣ Création du panier...');
    const [cartResult] = await pool.query(
      'INSERT INTO carts (buyer_id) VALUES (?)',
      [buyer.id]
    );
    const cartId = cartResult.insertId;
    console.log(`   ✅ Panier créé (ID: ${cartId})\n`);
    
    // 5. Ajouter les produits au panier
    console.log('5️⃣ Ajout des produits au panier...');
    for (const product of selectedProducts) {
      await pool.query(
        'INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)',
        [cartId, product.id, product.quantity]
      );
      console.log(`   ✅ Ajouté: ${product.name} x${product.quantity}`);
    }
    console.log('');
    
    // 6. Calculer le total
    const subtotal = selectedProducts.reduce((sum, p) => sum + (parseFloat(p.price) * p.quantity), 0);
    const deliveryFee = 1000; // Frais de livraison standard
    const total = subtotal + deliveryFee;
    
    console.log('6️⃣ Calcul du montant:');
    console.log(`   Sous-total: ${subtotal.toLocaleString('fr-FR')} FCFA`);
    console.log(`   Frais de livraison: ${deliveryFee.toLocaleString('fr-FR')} FCFA`);
    console.log(`   ✅ TOTAL: ${total.toLocaleString('fr-FR')} FCFA\n`);
    
    // 7. Créer la commande (simulation de l'API)
    console.log('7️⃣ Création de la commande multi-boutiques...');
    
    // Déterminer le shop_id (NULL pour multi-boutiques)
    const uniqueShops = [...new Set(selectedProducts.map(p => p.shop_id))];
    const isMultiShop = uniqueShops.length > 1;
    const orderShopId = isMultiShop ? null : selectedProducts[0].shop_id;
    
    console.log(`   Type: ${isMultiShop ? 'MULTI-BOUTIQUES' : 'mono-boutique'}`);
    console.log(`   Nombre de boutiques: ${uniqueShops.length}`);
    console.log(`   shop_id dans orders: ${orderShopId === null ? 'NULL' : orderShopId}`);
    
    const [orderResult] = await pool.query(`
      INSERT INTO orders (buyer_id, shop_id, total, payment_method, shipping_address, status, delivery_commission)
      VALUES (?, ?, ?, 'mobile_money', 'Adresse de test', 'pending', ?)
    `, [buyer.id, orderShopId, total, deliveryFee]);
    
    const orderId = orderResult.insertId;
    console.log(`   ✅ Commande créée (ID: ${orderId})\n`);
    
    // 8. Créer les order items
    console.log('8️⃣ Ajout des articles à la commande...');
    for (const product of selectedProducts) {
      await pool.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [orderId, product.id, product.quantity, product.price]
      );
      console.log(`   ✅ ${product.name} x${product.quantity}`);
    }
    console.log('');
    
    // 9. Vider le panier
    await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    console.log('9️⃣ Panier vidé\n');
    
    // 10. Afficher le résumé
    console.log('📊 RÉSUMÉ DE LA COMMANDE:\n');
    console.log(`   ID Commande: ${orderId}`);
    console.log(`   Acheteur: ${buyer.full_name}`);
    console.log(`   Type: ${isMultiShop ? '🏬 MULTI-BOUTIQUES' : '🏪 mono-boutique'}`);
    console.log(`   Boutiques impliquées: ${uniqueShops.length}`);
    
    console.log('\n   Détail par boutique:');
    for (const shopId of uniqueShops) {
      const shopProducts = selectedProducts.filter(p => p.shop_id === shopId);
      const shopTotal = shopProducts.reduce((sum, p) => sum + (parseFloat(p.price) * p.quantity), 0);
      const shopName = shopProducts[0].shop_name;
      
      console.log(`\n   📦 ${shopName}:`);
      shopProducts.forEach(p => {
        console.log(`      - ${p.name} x${p.quantity} = ${(parseFloat(p.price) * p.quantity).toLocaleString('fr-FR')} FCFA`);
      });
      console.log(`      Sous-total: ${shopTotal.toLocaleString('fr-FR')} FCFA`);
      console.log(`      Part frais livraison: ${(deliveryFee / uniqueShops.length).toFixed(0)} FCFA`);
    }
    
    console.log(`\n   💰 Total global: ${total.toLocaleString('fr-FR')} FCFA`);
    console.log(`\n✅ Test terminé avec succès!\n`);
    
    // 11. Test de récupération
    console.log('🔍 Test de récupération de la commande...\n');
    
    const [orderDetails] = await pool.query(`
      SELECT 
        o.*,
        u.full_name as buyer_name,
        s.name as shop_name
      FROM orders o
      JOIN users u ON o.buyer_id = u.id
      LEFT JOIN shops s ON o.shop_id = s.id
      WHERE o.id = ?
    `, [orderId]);
    
    if (orderDetails.length > 0) {
      const order = orderDetails[0];
      console.log(`   Commande #${order.id}`);
      console.log(`   Acheteur: ${order.buyer_name}`);
      console.log(`   Boutique(s): ${order.shop_name || 'Multi-boutiques (NULL)'}`);
      console.log(`   Montant: ${parseFloat(order.total).toLocaleString('fr-FR')} FCFA`);
      console.log(`   Statut: ${order.status}\n`);
      
      // Récupérer les items avec infos boutiques
      const [items] = await pool.query(`
        SELECT 
          oi.*,
          p.name as product_name,
          p.shop_id,
          s.name as shop_name
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        JOIN shops s ON p.shop_id = s.id
        WHERE oi.order_id = ?
      `, [orderId]);
      
      console.log('   Articles:');
      const shopGroups = {};
      items.forEach(item => {
        if (!shopGroups[item.shop_name]) {
          shopGroups[item.shop_name] = [];
        }
        shopGroups[item.shop_name].push(item);
      });
      
      Object.keys(shopGroups).forEach(shopName => {
        console.log(`\n   📦 ${shopName}:`);
        shopGroups[shopName].forEach(item => {
          console.log(`      - ${item.product_name} x${item.quantity} = ${(parseFloat(item.price) * item.quantity).toLocaleString('fr-FR')} FCFA`);
        });
      });
      
      console.log('\n   ✅ Récupération réussie!\n');
    }
    
  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

// Exécuter le test
testMultiShopOrder()
  .then(() => {
    console.log('🎉 Script terminé');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Erreur fatale:', error);
    process.exit(1);
  });

