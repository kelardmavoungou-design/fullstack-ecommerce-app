const mysql = require('mysql2/promise');
const { applyCommission } = require('./services/paymentService');

async function testCommission94() {
  try {
    console.log('🧪 Test de collecte de commission pour CMD-94...');

    // Vérifier l'état actuel
    const pool = mysql.createPool({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'sombango'
    });

    const [adminWalletBefore] = await pool.execute('SELECT * FROM admin_wallet LIMIT 1');
    console.log('🏦 Solde admin_wallet AVANT:', adminWalletBefore[0]);

    const [adminTransactionsBefore] = await pool.execute(
      'SELECT COUNT(*) as count FROM admin_wallet_transactions WHERE order_id = 94'
    );
    console.log('💰 Transactions admin_wallet pour CMD-94 AVANT:', adminTransactionsBefore[0]);

    // Appliquer la commission
    console.log('🔄 Application de la commission pour CMD-94...');
    const result = await applyCommission(94);

    console.log('✅ Résultat applyCommission:', result);

    // Vérifier l'état après
    const [adminWalletAfter] = await pool.execute('SELECT * FROM admin_wallet LIMIT 1');
    console.log('🏦 Solde admin_wallet APRÈS:', adminWalletAfter[0]);

    const [adminTransactionsAfter] = await pool.execute(
      'SELECT * FROM admin_wallet_transactions WHERE order_id = 94 ORDER BY created_at DESC'
    );
    console.log('💰 Transactions admin_wallet pour CMD-94 APRÈS:', adminTransactionsAfter);

    await pool.end();

  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

testCommission94();