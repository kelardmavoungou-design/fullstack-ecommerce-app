const pool = require('./config/database');

async function createWalletTables() {
  console.log('📦 Création des tables de portefeuille\n');
  
  try {
    // 1. Create wallet_balances table
    console.log('1️⃣ Création de la table wallet_balances...');
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS wallet_balances (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        balance DECIMAL(10, 2) DEFAULT 0.00,
        available_balance DECIMAL(10, 2) DEFAULT 0.00,
        pending_balance DECIMAL(10, 2) DEFAULT 0.00,
        currency VARCHAR(10) DEFAULT 'XAF',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_wallet (user_id),
        INDEX idx_user_id (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    console.log('✅ Table wallet_balances créée\n');

    // 2. Create wallet_transactions table
    console.log('2️⃣ Création de la table wallet_transactions...');
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS wallet_transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        transaction_type ENUM('credit', 'debit', 'withdrawal', 'commission', 'refund') NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        balance_after DECIMAL(10, 2) NOT NULL,
        description TEXT,
        reference_id VARCHAR(100),
        status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
        payment_method VARCHAR(50),
        metadata JSON,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_reference_id (reference_id),
        INDEX idx_transaction_type (transaction_type),
        INDEX idx_status (status),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    console.log('✅ Table wallet_transactions créée\n');

    // 3. Verify tables
    console.log('3️⃣ Vérification des tables...');
    
    const [walletBalancesCols] = await pool.query(`
      SELECT COLUMN_NAME, DATA_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'wallet_balances'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Colonnes de wallet_balances:');
    walletBalancesCols.forEach(col => {
      console.log(`  ✓ ${col.COLUMN_NAME}: ${col.DATA_TYPE}`);
    });
    console.log();

    const [walletTransactionsCols] = await pool.query(`
      SELECT COLUMN_NAME, DATA_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'wallet_transactions'
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Colonnes de wallet_transactions:');
    walletTransactionsCols.forEach(col => {
      console.log(`  ✓ ${col.COLUMN_NAME}: ${col.DATA_TYPE}`);
    });
    console.log();

    // 4. Initialize wallet_balances for existing sellers
    console.log('4️⃣ Initialisation des portefeuilles pour les vendeurs existants...');
    
    const [sellers] = await pool.query(`
      SELECT u.id, u.full_name, u.wallet_balance 
      FROM users u 
      JOIN roles r ON u.role_id = r.id 
      WHERE r.name = 'seller'
    `);
    
    console.log(`   Trouvé ${sellers.length} vendeur(s)\n`);
    
    for (const seller of sellers) {
      const balance = parseFloat(seller.wallet_balance || 0);
      
      // Check if wallet already exists
      const [existing] = await pool.query(
        'SELECT id FROM wallet_balances WHERE user_id = ?',
        [seller.id]
      );
      
      if (existing.length === 0) {
        await pool.query(
          `INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency) 
           VALUES (?, ?, ?, 0, 'XAF')`,
          [seller.id, balance, balance]
        );
        console.log(`   ✓ Portefeuille créé pour: ${seller.full_name} (${balance} FCFA)`);
      } else {
        console.log(`   → Portefeuille existe déjà pour: ${seller.full_name}`);
      }
    }
    
    console.log('\n✅ Migration terminée avec succès!');
    console.log('   Les tables de portefeuille sont prêtes à être utilisées.\n');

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
createWalletTables();
