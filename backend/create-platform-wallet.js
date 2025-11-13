const pool = require('./config/database');

async function createPlatformWallet() {
  console.log('💰 Création de la table platform_wallet\n');
  
  try {
    // Vérifier si la table existe
    console.log('1️⃣ Vérification de l\'existence de la table...');
    const [tables] = await pool.query(`
      SELECT COUNT(*) as count
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'platform_wallet'
    `);
    
    if (tables[0].count > 0) {
      console.log('✅ La table platform_wallet existe déjà!');
      
      // Vérifier s'il y a déjà un enregistrement
      const [records] = await pool.query('SELECT * FROM platform_wallet LIMIT 1');
      if (records.length === 0) {
        console.log('2️⃣ Initialisation du solde plateforme...');
        await pool.query('INSERT INTO platform_wallet (balance) VALUES (0)');
        console.log('✅ Solde plateforme initialisé à 0 FCFA');
      } else {
        console.log(`✅ Solde plateforme: ${records[0].balance} FCFA`);
      }
    } else {
      console.log('⚠️  La table platform_wallet n\'existe pas.');
      console.log('2️⃣ Création de la table...');
      
      await pool.query(`
        CREATE TABLE platform_wallet (
          id INT PRIMARY KEY AUTO_INCREMENT,
          balance DECIMAL(10,2) NOT NULL DEFAULT 0.00,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);
      
      console.log('✅ Table créée avec succès!');
      
      console.log('3️⃣ Initialisation du solde...');
      await pool.query('INSERT INTO platform_wallet (balance) VALUES (0)');
      console.log('✅ Solde initialisé à 0 FCFA');
    }
    
    // Vérification finale
    console.log('\n4️⃣ Vérification finale...');
    const [finalCheck] = await pool.query('SELECT * FROM platform_wallet LIMIT 1');
    if (finalCheck.length > 0) {
      console.log('📊 Solde plateforme:');
      console.log(`   ID: ${finalCheck[0].id}`);
      console.log(`   Balance: ${finalCheck[0].balance} FCFA`);
      console.log(`   Créé le: ${finalCheck[0].created_at}`);
    }
    
    console.log('\n✅ Configuration terminée avec succès!');
    console.log('   Le système de wallet est maintenant complètement opérationnel.\n');
    
  } catch (error) {
    console.error('\n❌ Erreur:', error.message);
    console.error('   Code:', error.code);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

// Exécuter
createPlatformWallet();
