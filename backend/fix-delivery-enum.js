const mysql = require('mysql2/promise');

async function fixDeliveryEnum() {
  let conn;
  try {
    // Create connection
    conn = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'sombango'
    });

    console.log('🔌 Connected to database');

    // Update the enum to include 'livré' and 'échoué'
    const sql = `
      ALTER TABLE deliveries 
      MODIFY COLUMN status ENUM(
        'en_attente',
        'collecte_en_cours',
        'en_route',
        'livré',
        'échoué',
        'en_attente_approbation_vendeur'
      ) NOT NULL DEFAULT 'en_attente'
    `;

    await conn.query(sql);
    
    console.log('✅ Delivery status enum updated successfully!');
    console.log('   Added values: livré, échoué');
    
  } catch (error) {
    console.error('❌ Error updating enum:', error.message);
    throw error;
  } finally {
    if (conn) {
      await conn.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run the fix
fixDeliveryEnum()
  .then(() => {
    console.log('\n🎉 Migration completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration failed:', error);
    process.exit(1);
  });
