const pool = require('./config/database');
const prisma = require('./config/prisma');

async function clearWalletData() {
  try {
    console.log('🧹 Suppression des données du portefeuille...');

    // Supprimer toutes les transactions du portefeuille
    await pool.query('DELETE FROM wallet_transactions');
    console.log('✅ Transactions supprimées');

    // Reset tous les soldes du portefeuille à zéro
    await pool.query(`
      UPDATE wallet_balances
      SET balance = 0,
          available_balance = 0,
          pending_balance = 0,
          updated_at = CURRENT_TIMESTAMP
    `);
    console.log('✅ Soldes du portefeuille remis à zéro');

    // Reset les soldes des utilisateurs dans Prisma
    await prisma.user.updateMany({
      data: {
        wallet_balance: 0,
        total_sales: 0
      }
    });
    console.log('✅ Soldes utilisateurs remis à zéro');

    // Reset le portefeuille plateforme
    await pool.query('UPDATE platform_wallet SET balance = 0, updated_at = CURRENT_TIMESTAMP');
    console.log('✅ Portefeuille plateforme remis à zéro');

    console.log('🎉 Toutes les données du portefeuille ont été supprimées !');
    console.log('💡 Vous pouvez maintenant refaire la procédure en temps réel.');

  } catch (error) {
    console.error('❌ Erreur lors de la suppression des données:', error);
  } finally {
    await prisma.$disconnect();
    process.exit(0);
  }
}

clearWalletData();