const mysql = require('mysql2/promise');
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'sombango'
});

async function checkOrder92() {
  try {
    console.log('🔍 Vérification de la commande CMD-92...');

    // Vérifier la commande
    const [orders] = await pool.execute(
      'SELECT id, status, payment_method, delivery_code, delivery_commission FROM orders WHERE id = 92'
    );

    if (orders.length === 0) {
      console.log('❌ Commande CMD-92 non trouvée');
      return;
    }

    const order = orders[0];
    console.log('📋 Détails commande CMD-92:', order);

    // Vérifier les transactions admin_wallet
    const [adminTransactions] = await pool.execute(
      'SELECT * FROM admin_wallet_transactions WHERE order_id = 92 ORDER BY created_at DESC'
    );

    console.log('💰 Transactions admin_wallet pour CMD-92:', adminTransactions);

    // Vérifier le solde admin_wallet
    const [adminWallet] = await pool.execute('SELECT * FROM admin_wallet LIMIT 1');
    console.log('🏦 Solde admin_wallet:', adminWallet[0]);

    // Vérifier si la livraison existe
    const [deliveries] = await pool.execute(
      'SELECT id, status, delivered_at FROM deliveries WHERE order_id = 92'
    );

    console.log('🚚 Livraisons pour CMD-92:', deliveries);

  } catch (error) {
    console.error('Erreur:', error);
  } finally {
    await pool.end();
  }
}

checkOrder92();