const { PrismaClient } = require('@prisma/client');
const pool = require('./config/database');
const prisma = new PrismaClient();

async function testCampaignPayment() {
  try {
    console.log('🧪 Test du paiement de campagne publicitaire...\n');

    // Créer un vendeur de test avec un solde initial
    const initialBalance = 5000; // 5000 F CFA
    const campaignBudget = 1143; // Budget de la campagne

    console.log(`💰 Solde initial du vendeur: ${initialBalance} F CFA`);
    console.log(`📢 Budget de la campagne: ${campaignBudget} F CFA\n`);

    // Créer un vendeur de test
    const testSeller = await prisma.user.create({
      data: {
        full_name: 'Test Seller Campaign',
        email: `test_campaign_${Date.now()}@example.com`,
        phone_number: '237690000000',
        password_hash: 'hashed_password',
        wallet_balance: initialBalance,
        role_id: 2 // vendeur
      }
    });

    console.log(`✅ Vendeur créé: ${testSeller.full_name} (ID: ${testSeller.id})`);

    // Créer une boutique pour le vendeur
    const testShop = await prisma.shop.create({
      data: {
        seller_id: testSeller.id,
        name: 'Test Shop Campaign',
        description: 'Boutique de test pour campagne',
        logo: 'test_logo.jpg',
        is_active: true
      }
    });

    console.log(`✅ Boutique créée: ${testShop.name} (ID: ${testShop.id})`);

    // Créer une campagne en brouillon
    const campaign = await prisma.adCampaign.create({
      data: {
        shop_id: testShop.id,
        title: 'Test Campaign',
        description: 'Campagne de test',
        image: 'test_image.jpg',
        target_url: 'http://localhost:5173/shop/' + testShop.id,
        budget_type: 'total',
        total_budget: campaignBudget,
        daily_budget: null,
        start_date: new Date('2025-10-28'),
        end_date: new Date('2025-11-05'),
        status: 'draft',
        payment_status: 'unpaid'
      }
    });

    console.log(`✅ Campagne créée: "${campaign.title}" (ID: ${campaign.id})`);
    console.log(`   Budget: ${campaign.total_budget} F CFA\n`);

    // Vérifier le solde avant paiement
    const sellerBefore = await prisma.user.findUnique({
      where: { id: testSeller.id }
    });

    const [walletBefore] = await pool.query('SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?', [testSeller.id]);

    console.log('🔍 État avant paiement:');
    console.log(`   users.wallet_balance: ${sellerBefore.wallet_balance} F CFA`);
    console.log(`   wallet_balances.balance: ${walletBefore.length > 0 ? walletBefore[0].balance : 'N/A'} F CFA`);
    console.log(`   wallet_balances.available_balance: ${walletBefore.length > 0 ? walletBefore[0].available_balance : 'N/A'} F CFA\n`);

    // Simuler le paiement de la campagne
    console.log('💳 Simulation du paiement...');

    const result = await prisma.$transaction(async (tx) => {
      // Déduire du wallet du vendeur
      await tx.user.update({
        where: { id: testSeller.id },
        data: {
          wallet_balance: { decrement: campaignBudget }
        }
      });

      // Mettre à jour la table wallet_balances pour cohérence
      const [existingWallet] = await pool.query('SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?', [testSeller.id]);
      if (existingWallet.length > 0) {
        const currentBalance = parseFloat(existingWallet[0].balance || 0);
        const newBalance = currentBalance - campaignBudget;
        await pool.query('UPDATE wallet_balances SET balance = ?, available_balance = available_balance - ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?', [newBalance, campaignBudget, testSeller.id]);
      } else {
        // Si aucun wallet n'existe, créer avec le solde restant
        const remainingBalance = initialBalance - campaignBudget;
        await pool.query('INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency) VALUES (?, ?, ?, 0, "XAF")', [testSeller.id, remainingBalance, remainingBalance]);
      }

      // Mettre à jour la campagne
      const updatedCampaign = await tx.adCampaign.update({
        where: { id: campaign.id },
        data: {
          status: 'pending',
          payment_status: 'paid',
          payment_method: 'wallet',
          paid_amount: campaignBudget,
          paid_at: new Date(),
          submitted_at: new Date()
        }
      });

      return updatedCampaign;
    });

    console.log('✅ Paiement simulé avec succès!\n');

    // Vérifier le solde après paiement
    const sellerAfter = await prisma.user.findUnique({
      where: { id: testSeller.id }
    });

    const [walletAfter] = await pool.query('SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?', [testSeller.id]);

    const expectedRemaining = initialBalance - campaignBudget;

    console.log('🔍 État après paiement:');
    console.log(`   users.wallet_balance: ${sellerAfter.wallet_balance} F CFA`);
    console.log(`   wallet_balances.balance: ${walletAfter[0].balance} F CFA`);
    console.log(`   wallet_balances.available_balance: ${walletAfter[0].available_balance} F CFA`);
    console.log(`   Montant attendu restant: ${expectedRemaining} F CFA\n`);

    // Vérifications
    const tests = [
      {
        name: 'users.wallet_balance mis à jour',
        passed: sellerAfter.wallet_balance === expectedRemaining,
        expected: expectedRemaining,
        actual: sellerAfter.wallet_balance
      },
      {
        name: 'wallet_balances.balance mis à jour',
        passed: parseFloat(walletAfter[0].balance) === expectedRemaining,
        expected: expectedRemaining,
        actual: parseFloat(walletAfter[0].balance)
      },
      {
        name: 'wallet_balances.available_balance mis à jour',
        passed: parseFloat(walletAfter[0].available_balance) === expectedRemaining,
        expected: expectedRemaining,
        actual: parseFloat(walletAfter[0].available_balance)
      },
      {
        name: 'Campagne marquée comme payée',
        passed: result.payment_status === 'paid',
        expected: 'paid',
        actual: result.payment_status
      }
    ];

    console.log('📊 Résultats des tests:');
    let allPassed = true;
    tests.forEach(test => {
      const status = test.passed ? '✅' : '❌';
      console.log(`   ${status} ${test.name}: ${test.passed ? 'PASS' : 'FAIL'}`);
      if (!test.passed) {
        console.log(`      Attendu: ${test.expected}, Reçu: ${test.actual}`);
        allPassed = false;
      }
    });

    console.log(`\n🎯 Test ${allPassed ? 'RÉUSSI' : 'ÉCHOUÉ'}!`);

    // Nettoyage
    console.log('\n🧹 Nettoyage des données de test...');
    await prisma.adCampaign.delete({ where: { id: campaign.id } });
    await prisma.shop.delete({ where: { id: testShop.id } });
    await prisma.user.delete({ where: { id: testSeller.id } });
    await pool.query('DELETE FROM wallet_balances WHERE user_id = ?', [testSeller.id]);

    console.log('✅ Nettoyage terminé.');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  } finally {
    await prisma.$disconnect();
    process.exit(0);
  }
}

testCampaignPayment();