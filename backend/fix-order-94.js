const mysql = require('mysql2/promise');
const { applyCommission } = require('./services/paymentService');

async function fixOrder94() {
  try {
    console.log('🔧 Correction de CMD-94...');

    const pool = mysql.createPool({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'sombango'
    });

    // 1. Mettre à jour la commission de livraison dans la commande
    console.log('📝 Mise à jour de la commission de livraison...');
    await pool.execute(
      'UPDATE orders SET delivery_commission = 1000.00 WHERE id = 94'
    );
    console.log('✅ Commission de livraison mise à jour à 1000 FCFA');

    // 2. Vérifier l'état avant collecte
    const [adminWalletBefore] = await pool.execute('SELECT * FROM admin_wallet LIMIT 1');
    console.log('🏦 Solde admin_wallet AVANT:', adminWalletBefore[0]);

    // 3. Appliquer la commission
    console.log('🔄 Application de la commission pour CMD-94...');
    const result = await applyCommission(94);
    console.log('✅ Résultat applyCommission:', result);

    // 4. Vérifier l'état après
    const [adminWalletAfter] = await pool.execute('SELECT * FROM admin_wallet LIMIT 1');
    console.log('🏦 Solde admin_wallet APRÈS:', adminWalletAfter[0]);

    const [adminTransactions] = await pool.execute(
      'SELECT * FROM admin_wallet_transactions WHERE order_id = 94 ORDER BY created_at DESC'
    );
    console.log('💰 Transactions admin_wallet pour CMD-94:', adminTransactions);

    await pool.end();

    console.log('🎉 CMD-94 corrigée avec succès !');

  } catch (error) {
    console.error('❌ Erreur lors de la correction:', error);
  }
}

fixOrder94();