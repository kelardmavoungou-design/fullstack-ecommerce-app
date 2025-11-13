const pool = require('./config/database');

async function addBankAccountHolderColumn() {
  console.log('📦 Migration: Ajout de la colonne bank_account_holder\n');
  
  try {
    // Vérifier si la colonne existe
    console.log('1️⃣ Vérification de l\'existence de la colonne...');
    const [columns] = await pool.query(`
      SELECT COUNT(*) as count
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users'
        AND COLUMN_NAME = 'bank_account_holder'
    `);
    
    if (columns[0].count > 0) {
      console.log('✅ La colonne bank_account_holder existe déjà!');
      console.log('   Aucune migration nécessaire.\n');
    } else {
      console.log('⚠️  La colonne bank_account_holder n\'existe pas.');
      console.log('2️⃣ Ajout de la colonne...');
      
      await pool.query(`
        ALTER TABLE users 
        ADD COLUMN bank_account_holder VARCHAR(100) NULL 
        AFTER bank_provider
      `);
      
      console.log('✅ Colonne ajoutée avec succès!\n');
    }
    
    // Vérification finale
    console.log('3️⃣ Vérification finale de la structure...');
    const [finalCheck] = await pool.query(`
      SELECT 
        COLUMN_NAME,
        DATA_TYPE,
        CHARACTER_MAXIMUM_LENGTH,
        IS_NULLABLE,
        COLUMN_DEFAULT
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users'
        AND COLUMN_NAME IN ('bank_account', 'bank_name', 'bank_provider', 'bank_account_holder', 'bank_verified')
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Colonnes wallet configurées:');
    finalCheck.forEach(col => {
      console.log(`  ✓ ${col.COLUMN_NAME}: ${col.DATA_TYPE}(${col.CHARACTER_MAXIMUM_LENGTH || 'N/A'}) ${col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });
    
    console.log('\n✅ Migration terminée avec succès!');
    console.log('   Le wallet administrateur est maintenant prêt à être utilisé.\n');
    
  } catch (error) {
    console.error('\n❌ Erreur lors de la migration:', error.message);
    console.error('   Code d\'erreur:', error.code);
    
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('\nℹ️  La colonne existe déjà, ignoré.');
    }
  } finally {
    await pool.end();
    process.exit(0);
  }
}

// Exécuter la migration
addBankAccountHolderColumn();
