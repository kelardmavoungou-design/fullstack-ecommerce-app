const pool = require('./config/database');

async function fixEmptyOrderStatus() {
  try {
    console.log('🔍 Recherche des commandes avec un statut vide...');
    
    // Trouver toutes les commandes avec un statut vide ou NULL
    const [orders] = await pool.query(`
      SELECT id, status, payment_method, is_delivered, created_at
      FROM orders 
      WHERE status = '' OR status IS NULL
    `);
    
    console.log(`📊 Trouvé ${orders.length} commande(s) avec un statut vide ou NULL`);
    
    if (orders.length === 0) {
      console.log('✅ Aucune commande à réparer. Vérification des autres problèmes...');
      
      // Vérifier s'il y a des valeurs invalides
      const [invalidOrders] = await pool.query(`
        SELECT id, status, payment_method, is_delivered, created_at
        FROM orders 
        WHERE status NOT IN ('pending', 'paid', 'shipped', 'delivered', 'cancelled', 'awaiting_seller_approval')
      `);
      
      if (invalidOrders.length > 0) {
        console.log(`⚠️ Trouvé ${invalidOrders.length} commande(s) avec un statut invalide:`);
        invalidOrders.forEach(order => {
          console.log(`  - Commande #${order.id}: status="${order.status}"`);
        });
        
        console.log('\n🔧 Réparation des statuts invalides...');
        for (const order of invalidOrders) {
          let newStatus = 'pending';
          
          // Déterminer le bon statut basé sur l'état de la commande
          if (order.is_delivered) {
            newStatus = 'delivered';
          } else if (order.payment_method === 'cash_on_delivery') {
            newStatus = 'pending';
          } else {
            newStatus = 'paid';
          }
          
          await pool.query(`
            UPDATE orders 
            SET status = ? 
            WHERE id = ?
          `, [newStatus, order.id]);
          
          console.log(`  ✅ Commande #${order.id}: "${order.status}" → "${newStatus}"`);
        }
        
        console.log('\n✅ Tous les statuts invalides ont été réparés !');
      } else {
        console.log('✅ Tous les statuts sont valides');
      }
      
      return;
    }
    
    console.log('\n📝 Détails des commandes à réparer:');
    orders.forEach(order => {
      console.log(`  - Commande #${order.id}: payment="${order.payment_method}", delivered=${order.is_delivered}, created=${order.created_at}`);
    });
    
    console.log('\n🔧 Réparation en cours...');
    
    for (const order of orders) {
      let newStatus = 'pending';
      
      // Déterminer le bon statut basé sur l'état de la commande
      if (order.is_delivered) {
        newStatus = 'delivered';
      } else if (order.payment_method === 'cash_on_delivery') {
        newStatus = 'pending';
      } else {
        newStatus = 'paid';
      }
      
      await pool.query(`
        UPDATE orders 
        SET status = ? 
        WHERE id = ?
      `, [newStatus, order.id]);
      
      console.log(`  ✅ Commande #${order.id}: "" → "${newStatus}"`);
    }
    
    console.log('\n✅ Toutes les commandes ont été réparées !');
    console.log('\n📊 Récapitulatif:');
    console.log(`  - Commandes réparées: ${orders.length}`);
    
    // Vérification finale
    console.log('\n🔍 Vérification finale...');
    const [remainingBadOrders] = await pool.query(`
      SELECT COUNT(*) as count
      FROM orders 
      WHERE status = '' OR status IS NULL OR status NOT IN ('pending', 'paid', 'shipped', 'delivered', 'cancelled', 'awaiting_seller_approval')
    `);
    
    if (remainingBadOrders[0].count === 0) {
      console.log('✅ Tous les statuts de commandes sont maintenant valides !');
      console.log('\n🎉 Réparation terminée avec succès !');
      console.log('\n📝 Prochaines étapes:');
      console.log('   1. Redémarrez votre serveur backend');
      console.log('   2. Réessayez de confirmer la livraison');
    } else {
      console.log(`⚠️ Il reste encore ${remainingBadOrders[0].count} commande(s) avec un statut problématique`);
    }
    
  } catch (error) {
    console.error('❌ Erreur lors de la réparation:', error);
  } finally {
    process.exit(0);
  }
}

// Exécuter le script
fixEmptyOrderStatus();
