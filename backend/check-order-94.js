const mysql = require('mysql2/promise');
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'sombango'
});

async function checkOrder94() {
  try {
    console.log('🔍 Vérification de la commande CMD-94...');

    // Vérifier la commande
    const [orders] = await pool.execute(
      'SELECT id, status, payment_method, delivery_code, delivery_commission FROM orders WHERE id = 94'
    );

    if (orders.length === 0) {
      console.log('❌ Commande CMD-94 non trouvée');
      return;
    }

    const order = orders[0];
    console.log('📋 Détails commande CMD-94:', order);

    // Vérifier les items de la commande
    const [orderItems] = await pool.execute(`
      SELECT oi.*, p.name as product_name, p.price as product_price, s.name as shop_name
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      WHERE oi.order_id = 94
    `);

    console.log('📦 Items de la commande CMD-94:', orderItems);

    // Calculer le sous-total
    const subtotal = orderItems.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
    console.log('💰 Sous-total calculé:', subtotal);

    // Vérifier si la livraison existe
    const [deliveries] = await pool.execute(
      'SELECT id, status, delivered_at FROM deliveries WHERE order_id = 94'
    );

    console.log('🚚 Livraisons pour CMD-94:', deliveries);

  } catch (error) {
    console.error('Erreur:', error);
  } finally {
    await pool.end();
  }
}

checkOrder94();