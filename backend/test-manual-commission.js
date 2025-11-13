const mysql = require('mysql2/promise');
const { applyCommission } = require('./services/paymentService');

async function testManualCommission() {
  try {
    console.log('🧪 Test manuel de collecte de commission pour CMD-92...');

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
      'SELECT COUNT(*) as count FROM admin_wallet_transactions WHERE order_id = 92'
    );
    console.log('💰 Transactions admin_wallet pour CMD-92 AVANT:', adminTransactionsBefore[0]);

    // Appliquer manuellement la commission
    console.log('🔄 Application manuelle de la commission pour CMD-92...');
    const result = await applyCommission(92);

    console.log('✅ Résultat applyCommission:', result);

    // Vérifier l'état après
    const [adminWalletAfter] = await pool.execute('SELECT * FROM admin_wallet LIMIT 1');
    console.log('🏦 Solde admin_wallet APRÈS:', adminWalletAfter[0]);

    const [adminTransactionsAfter] = await pool.execute(
      'SELECT * FROM admin_wallet_transactions WHERE order_id = 92 ORDER BY created_at DESC'
    );
    console.log('💰 Transactions admin_wallet pour CMD-92 APRÈS:', adminTransactionsAfter);

    await pool.end();

  } catch (error) {
    console.error('❌ Erreur lors du test manuel:', error);
  }
}

testManualCommission();