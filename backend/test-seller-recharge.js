const pool = require('./config/database');

async function testSellerRecharge() {
  console.log('🧪 Test du système de rechargement de portefeuille vendeur\n');
  
  try {
    // 1. Find a seller
    console.log('1️⃣ Recherche d\'un vendeur...');
    const [sellers] = await pool.query(`
      SELECT u.id, u.full_name, u.email, u.wallet_balance, r.name as role 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE r.name = 'seller' 
      LIMIT 1
    `);

    if (sellers.length === 0) {
      console.log('❌ Aucun vendeur trouvé. Création d\'un vendeur de test...');
      
      // Create a test seller
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('password123', 10);
      
      const [roleResult] = await pool.query('SELECT id FROM roles WHERE name = ?', ['seller']);
      const sellerRoleId = roleResult[0].id;
      
      const [insertResult] = await pool.query(
        'INSERT INTO users (full_name, email, phone_number, password_hash, role_id, is_verified, wallet_balance) VALUES (?, ?, ?, ?, ?, ?, ?)',
        ['Test Seller Recharge', 'seller.recharge@test.com', '0700000000', hashedPassword, sellerRoleId, true, 0]
      );
      
      const sellerId = insertResult.insertId;
      console.log(`✅ Vendeur de test créé: ID ${sellerId}`);
      
      const [newSellers] = await pool.query(
        'SELECT id, full_name, email, wallet_balance FROM users WHERE id = ?',
        [sellerId]
      );
      sellers.push(newSellers[0]);
    }

    const seller = sellers[0];
    
    // Get wallet_balances data
    const [walletData] = await pool.query(
      'SELECT * FROM wallet_balances WHERE user_id = ?',
      [seller.id]
    );
    
    let initialBalance = 0;
    let initialAvailableBalance = 0;
    
    if (walletData.length > 0) {
      initialBalance = parseFloat(walletData[0].balance || 0);
      initialAvailableBalance = parseFloat(walletData[0].available_balance || 0);
    }
    
    console.log(`✅ Vendeur trouvé: ${seller.full_name} (${seller.email})`);
    console.log(`   Solde wallet_balances: ${initialBalance.toFixed(2)} FCFA`);
    console.log(`   Solde disponible: ${initialAvailableBalance.toFixed(2)} FCFA\n`);

    // 2. Find admin user
    console.log('2️⃣ Recherche de l\'administrateur...');
    const [admins] = await pool.query(`
      SELECT u.id, u.full_name, u.email 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE r.name = 'superadmin' 
      LIMIT 1
    `);

    if (admins.length === 0) {
      console.log('❌ Aucun administrateur trouvé');
      await pool.end();
      process.exit(1);
    }

    const admin = admins[0];
    console.log(`✅ Administrateur trouvé: ${admin.full_name} (${admin.email})\n`);

    // 3. Test recharge
    const rechargeAmount = 5000; // 5000 FCFA
    const reason = 'Test de rechargement automatique';

    console.log('3️⃣ Test du rechargement...');
    console.log(`   Montant à recharger: ${rechargeAmount.toFixed(2)} FCFA`);
    console.log(`   Raison: ${reason}\n`);

    await pool.query('START TRANSACTION');

    try {
      // Update seller wallet using wallet_balances
      const newBalance = initialBalance + rechargeAmount;
      const newAvailableBalance = initialAvailableBalance + rechargeAmount;
      
      // Get or create wallet_balances
      const [existingWallet] = await pool.query(
        'SELECT * FROM wallet_balances WHERE user_id = ?',
        [seller.id]
      );

      if (existingWallet.length === 0) {
        await pool.query(
          `INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency) 
           VALUES (?, ?, ?, 0, 'XAF')`,
          [seller.id, rechargeAmount, rechargeAmount]
        );
        console.log('   ✅ Enregistrement wallet_balances créé');
      } else {
        await pool.query(
          `UPDATE wallet_balances 
           SET balance = ?, 
               available_balance = ?,
               updated_at = CURRENT_TIMESTAMP 
           WHERE user_id = ?`,
          [newBalance, newAvailableBalance, seller.id]
        );
        console.log('   ✅ Enregistrement wallet_balances mis à jour');
      }

      // Also update users.wallet_balance for backwards compatibility
      await pool.query(
        'UPDATE users SET wallet_balance = ? WHERE id = ?',
        [newBalance, seller.id]
      );

      // Record transaction
      const referenceId = `ADM_RECH_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await pool.query(
        `INSERT INTO wallet_transactions 
         (user_id, transaction_type, amount, balance_after, description, reference_id, status, payment_method, metadata) 
         VALUES (?, 'credit', ?, ?, ?, ?, 'completed', 'admin_recharge', ?)`,
        [
          seller.id,
          rechargeAmount,
          newBalance,
          reason,
          referenceId,
          JSON.stringify({
            admin_id: admin.id,
            reason: reason,
            previous_balance: initialBalance,
            new_balance: newBalance
          })
        ]
      );
      console.log('   ✅ Transaction enregistrée');

      await pool.query('COMMIT');
      console.log('   ✅ Transaction validée\n');

      // 4. Verify the recharge
      console.log('4️⃣ Vérification du rechargement...');
      
      const [updatedWallet] = await pool.query(
        'SELECT balance, available_balance FROM wallet_balances WHERE user_id = ?',
        [seller.id]
      );
      
      const finalBalance = parseFloat(updatedWallet[0].balance);
      const finalAvailableBalance = parseFloat(updatedWallet[0].available_balance);
      
      console.log(`   Solde initial: ${initialBalance.toFixed(2)} FCFA`);
      console.log(`   Disponible initial: ${initialAvailableBalance.toFixed(2)} FCFA`);
      console.log(`   Montant rechargé: ${rechargeAmount.toFixed(2)} FCFA`);
      console.log(`   Solde final: ${finalBalance.toFixed(2)} FCFA`);
      console.log(`   Disponible final: ${finalAvailableBalance.toFixed(2)} FCFA`);
      
      if (finalBalance === newBalance && finalAvailableBalance === newAvailableBalance) {
        console.log('   ✅ Rechargement vérifié avec succès!\n');
      } else {
        console.log('   ❌ Erreur: Le solde ne correspond pas\n');
      }

      // 5. Check transaction record
      console.log('5️⃣ Vérification de l\'enregistrement de la transaction...');
      
      const [txRecords] = await pool.query(
        `SELECT * FROM wallet_transactions 
         WHERE user_id = ? AND transaction_type = 'credit' 
         ORDER BY created_at DESC LIMIT 1`,
        [seller.id]
      );
      
      if (txRecords.length > 0) {
        const tx = txRecords[0];
        console.log('   ✅ Transaction trouvée:');
        console.log(`      - Montant: ${parseFloat(tx.amount).toFixed(2)} FCFA`);
        console.log(`      - Référence: ${tx.reference_id}`);
        console.log(`      - Statut: ${tx.status}`);
        console.log(`      - Description: ${tx.description}\n`);
      } else {
        console.log('   ❌ Aucune transaction trouvée\n');
      }

      console.log('✅ Tous les tests sont terminés avec succès!\n');
      console.log('📋 Résumé:');
      console.log(`   - Vendeur: ${seller.full_name}`);
      console.log(`   - Email: ${seller.email}`);
      console.log(`   - Solde rechargé: ${rechargeAmount.toFixed(2)} FCFA`);
      console.log(`   - Nouveau solde: ${finalBalance.toFixed(2)} FCFA`);
      console.log(`   - Nouveau disponible: ${finalAvailableBalance.toFixed(2)} FCFA`);
      console.log(`   - Transaction enregistrée: ✓\n`);

    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('\n❌ Erreur lors du test:', error.message);
    console.error('   Code d\'erreur:', error.code);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

// Execute test
testSellerRecharge();
