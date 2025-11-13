const pool = require('./config/database');

async function createAdminWalletTables() {
  console.log('🏦 Création des tables de portefeuille administrateur\n');

  try {
    // 1. Create admin_wallet table
    console.log('1️⃣ Création de la table admin_wallet...');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_wallet (
        id INT AUTO_INCREMENT PRIMARY KEY,
        balance DECIMAL(10, 2) DEFAULT 0.00,
        currency VARCHAR(10) DEFAULT 'XAF',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ Table admin_wallet créée\n');

    // 2. Create admin_wallet_transactions table
    console.log('2️⃣ Création de la table admin_wallet_transactions...');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_wallet_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        type ENUM('commission_livraison', 'revenu_pub', 'paiement_vendeur') NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        seller_id INT,
        order_id INT,
        description TEXT,
        status ENUM('pending', 'success', 'failed') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_type (type),
        INDEX idx_seller_id (seller_id),
        INDEX idx_order_id (order_id),
        INDEX idx_status (status),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    console.log('✅ Table admin_wallet_transactions créée\n');

    // 3. Verify tables
    console.log('3️⃣ Vérification des tables...');

    const [adminWalletCols] = await pool.query(`
      SELECT COLUMN_NAME, DATA_TYPE
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'admin_wallet'
      ORDER BY ORDINAL_POSITION
    `);

    console.log('Colonnes de admin_wallet:');
    adminWalletCols.forEach(col => {
      console.log(`  ✓ ${col.COLUMN_NAME}: ${col.DATA_TYPE}`);
    });
    console.log();

    const [adminWalletTransactionsCols] = await pool.query(`
      SELECT COLUMN_NAME, DATA_TYPE
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'admin_wallet_transactions'
      ORDER BY ORDINAL_POSITION
    `);

    console.log('Colonnes de admin_wallet_transactions:');
    adminWalletTransactionsCols.forEach(col => {
      console.log(`  ✓ ${col.COLUMN_NAME}: ${col.DATA_TYPE}`);
    });
    console.log();

    // 4. Initialize admin wallet with default balance
    console.log('4️⃣ Initialisation du portefeuille administrateur...');

    const [existingWallet] = await pool.query('SELECT id FROM admin_wallet LIMIT 1');

    if (existingWallet.length === 0) {
      await pool.query(
        'INSERT INTO admin_wallet (balance, currency) VALUES (0, "XAF")'
      );
      console.log('   ✓ Portefeuille administrateur créé avec solde 0 F CFA');
    } else {
      console.log('   → Portefeuille administrateur existe déjà');
    }

    console.log('\n✅ Migration terminée avec succès!');
    console.log('   Les tables de portefeuille administrateur sont prêtes à être utilisées.\n');

  } catch (error) {
    console.error('\n❌ Erreur lors de la migration:', error.message);
    console.error('   Code d\'erreur:', error.code);

    if (error.code === 'ER_TABLE_EXISTS_ERROR') {
      console.log('\nℹ️  Les tables existent déjà.');
    }
  } finally {
    await pool.end();
    process.exit(0);
  }
}

// Execute migration
createAdminWalletTables();