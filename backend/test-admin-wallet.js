const pool = require('./config/database');

async function testAdminWallet() {
  console.log('🧪 Test du système de portefeuille administrateur\n');

  try {
    // 1. Vérifier l'état actuel du portefeuille admin
    console.log('1️⃣ État actuel du portefeuille administrateur:');
    const [adminWallet] = await pool.query('SELECT * FROM admin_wallet LIMIT 1');

    if (adminWallet.length === 0) {
      console.log('   ❌ Aucun portefeuille administrateur trouvé');
      return;
    }

    const wallet = adminWallet[0];
    console.log(`   ✅ Balance: ${wallet.balance} ${wallet.currency}`);
    console.log(`   ✅ Créé le: ${wallet.created_at}`);
    console.log(`   ✅ Dernière mise à jour: ${wallet.updated_at || 'Jamais'}\n`);

    // 2. Vérifier les transactions récentes
    console.log('2️⃣ Transactions récentes:');
    const [transactions] = await pool.query(`
      SELECT * FROM admin_wallet_transactions
      ORDER BY created_at DESC
      LIMIT 10
    `);

    if (transactions.length === 0) {
      console.log('   ℹ️ Aucune transaction trouvée\n');
    } else {
      console.log(`   📊 ${transactions.length} transaction(s) trouvée(s):\n`);

      transactions.forEach((tx, index) => {
        console.log(`   ${index + 1}. ${tx.type.toUpperCase()}`);
        console.log(`      💰 Montant: ${tx.amount} FCFA`);
        console.log(`      📝 Description: ${tx.description}`);
        console.log(`      👤 Vendeur ID: ${tx.seller_id || 'N/A'}`);
        console.log(`      📦 Commande ID: ${tx.order_id || 'N/A'}`);
        console.log(`      ✅ Statut: ${tx.status}`);
        console.log(`      🕒 Date: ${tx.created_at}\n`);
      });
    }

    // 3. Statistiques des transactions
    console.log('3️⃣ Statistiques des transactions:');
    const [stats] = await pool.query(`
      SELECT
        type,
        COUNT(*) as count,
        SUM(amount) as total_amount,
        AVG(amount) as avg_amount,
        MIN(amount) as min_amount,
        MAX(amount) as max_amount
      FROM admin_wallet_transactions
      WHERE status = 'success'
      GROUP BY type
    `);

    if (stats.length === 0) {
      console.log('   ℹ️ Aucune statistique disponible\n');
    } else {
      stats.forEach(stat => {
        console.log(`   📈 ${stat.type.toUpperCase()}:`);
        console.log(`      🔢 Nombre: ${stat.count}`);
        console.log(`      💰 Total: ${stat.total_amount} FCFA`);
        console.log(`      📊 Moyenne: ${stat.avg_amount} FCFA`);
        console.log(`      📉 Minimum: ${stat.min_amount} FCFA`);
        console.log(`      📈 Maximum: ${stat.max_amount} FCFA\n`);
      });
    }

    // 4. Vérifier la cohérence des données
    console.log('4️⃣ Vérification de cohérence:');
    const [totalFromTransactions] = await pool.query(`
      SELECT SUM(amount) as total_credited
      FROM admin_wallet_transactions
      WHERE status = 'success'
    `);

    const totalCredited = totalFromTransactions[0].total_credited || 0;
    const walletBalance = parseFloat(wallet.balance);

    if (Math.abs(totalCredited - walletBalance) < 0.01) {
      console.log('   ✅ Balance cohérente avec les transactions');
    } else {
      console.log('   ❌ Incohérence détectée!');
      console.log(`      Balance portefeuille: ${walletBalance} FCFA`);
      console.log(`      Total transactions: ${totalCredited} FCFA`);
      console.log(`      Différence: ${Math.abs(totalCredited - walletBalance)} FCFA`);
    }

    console.log('\n🎉 Test terminé avec succès!');

  } catch (error) {
    console.error('\n❌ Erreur lors du test:', error.message);
    console.error('   Détails:', error);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

// Simuler quelques transactions de test
async function simulateTransactions() {
  console.log('\n🧪 Simulation de transactions de test...\n');

  try {
    // Simuler une commission de livraison
    const deliveryCommission = 500; // 5% de 10,000 FCFA
    await pool.query(`
      INSERT INTO admin_wallet_transactions
      (type, amount, seller_id, order_id, description, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'success', NOW())
    `, [
      'commission_livraison',
      deliveryCommission,
      1, // Vendeur ID fictif
      123, // Commande ID fictif
      `Commission livraison commande #123 - 5% de 10000 FCFA`,
      `DELIVERY_COMMISSION_TEST_${Date.now()}`
    ]);

    // Mettre à jour le solde
    await pool.query('UPDATE admin_wallet SET balance = balance + ? WHERE id = 1', [deliveryCommission]);

    // Simuler des revenus publicitaires
    const adRevenue = 100; // 10% de 1,000 FCFA
    await pool.query(`
      INSERT INTO admin_wallet_transactions
      (type, amount, seller_id, order_id, description, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'success', NOW())
    `, [
      'revenu_pub',
      adRevenue,
      2, // Vendeur ID fictif
      null, // Pas de commande
      `Revenus publicitaires campagne "Test Campaign" - 10% de 1000 FCFA`,
      `AD_REVENUE_TEST_${Date.now()}`
    ]);

    // Mettre à jour le solde
    await pool.query('UPDATE admin_wallet SET balance = balance + ? WHERE id = 1', [adRevenue]);

    console.log('✅ Transactions de test simulées avec succès');
    console.log(`   💰 Commission livraison: +${deliveryCommission} FCFA`);
    console.log(`   📢 Revenus pub: +${adRevenue} FCFA`);
    console.log(`   🏦 Nouveau solde estimé: +${deliveryCommission + adRevenue} FCFA\n`);

  } catch (error) {
    console.error('❌ Erreur lors de la simulation:', error.message);
  }
}

// Fonction principale
async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--simulate')) {
    await simulateTransactions();
  }

  await testAdminWallet();
}

// Exécuter le test
main();