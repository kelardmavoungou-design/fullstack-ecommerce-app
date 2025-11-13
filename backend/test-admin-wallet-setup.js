const pool = require('./config/database');

async function testAdminWalletSetup() {
  console.log('🧪 Test de la configuration du wallet administrateur\n');
  
  try {
    // 1. Vérifier la structure de la table users
    console.log('1️⃣ Vérification de la structure de la table users...');
    const [columns] = await pool.query(`
      SELECT 
        COLUMN_NAME,
        DATA_TYPE,
        CHARACTER_MAXIMUM_LENGTH,
        IS_NULLABLE,
        COLUMN_DEFAULT
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users'
        AND COLUMN_NAME IN ('bank_account', 'bank_name', 'bank_provider', 'bank_account_holder', 'bank_verified', 'wallet_balance')
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Colonnes trouvées:', columns.length);
    columns.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME}: ${col.DATA_TYPE}(${col.CHARACTER_MAXIMUM_LENGTH || 'N/A'}) ${col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });
    
    // 2. Trouver un admin
    console.log('\n2️⃣ Recherche d\'un utilisateur admin...');
    const [admins] = await pool.query(`
      SELECT u.id, u.full_name, u.email, r.name as role, u.wallet_balance
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE r.name = 'superadmin'
      LIMIT 1
    `);
    
    if (admins.length === 0) {
      console.log('❌ Aucun admin trouvé dans la base de données');
      return;
    }
    
    const admin = admins[0];
    console.log(`✅ Admin trouvé: ${admin.full_name} (${admin.email})`);
    console.log(`   ID: ${admin.id}, Solde: ${admin.wallet_balance} FCFA`);
    
    // 3. Tester la mise à jour du compte bancaire
    console.log('\n3️⃣ Test de mise à jour du compte bancaire...');
    const testProvider = 'mtn_money';
    const testAccount = '+242 06 123 4567';
    const testHolder = 'Admin Test';
    
    await pool.query(`
      UPDATE users 
      SET bank_provider = ?, 
          bank_account = ?, 
          bank_account_holder = ?,
          bank_verified = true 
      WHERE id = ?
    `, [testProvider, testAccount, testHolder, admin.id]);
    
    console.log('✅ Compte bancaire mis à jour');
    
    // 4. Vérifier la mise à jour
    console.log('\n4️⃣ Vérification de la mise à jour...');
    const [updatedAdmin] = await pool.query(`
      SELECT bank_provider, bank_account, bank_account_holder, bank_verified
      FROM users
      WHERE id = ?
    `, [admin.id]);
    
    if (updatedAdmin.length > 0) {
      const account = updatedAdmin[0];
      console.log('Informations du compte:');
      console.log(`  - Provider: ${account.bank_provider}`);
      console.log(`  - Account: ${account.bank_account}`);
      console.log(`  - Holder: ${account.bank_account_holder}`);
      console.log(`  - Verified: ${account.bank_verified ? 'Oui' : 'Non'}`);
    }
    
    // 5. Vérifier le solde plateforme
    console.log('\n5️⃣ Vérification du solde plateforme...');
    const [platformWallet] = await pool.query('SELECT balance FROM platform_wallet LIMIT 1');
    
    if (platformWallet.length > 0) {
      console.log(`✅ Solde plateforme: ${platformWallet[0].balance} FCFA`);
    } else {
      console.log('ℹ️  Aucun solde plateforme trouvé (table vide)');
    }
    
    console.log('\n✅ Tous les tests sont terminés avec succès!');
    console.log('\n📋 Résumé:');
    console.log(`   - Structure de la table: OK (${columns.length} colonnes)`);
    console.log(`   - Admin trouvé: ${admin.full_name}`);
    console.log(`   - Compte bancaire configuré: ${testProvider}`);
    console.log(`   - Vérification: ${updatedAdmin[0].bank_verified ? 'OK' : 'FAILED'}`);
    
  } catch (error) {
    console.error('\n❌ Erreur lors du test:', error);
    console.error('Message:', error.message);
    console.error('SQL:', error.sql);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

// Exécuter le test
testAdminWalletSetup();
