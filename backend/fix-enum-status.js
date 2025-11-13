const mysql = require('mysql2/promise');

(async () => {
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sombango'
  });

  try {
    console.log('🔧 Ajout de la valeur "approved" à l\'enum status...\n');
    
    await pool.query(`
      ALTER TABLE ad_campaigns
      MODIFY COLUMN status ENUM(
        'draft',
        'pending',
        'approved',
        'active',
        'paused',
        'completed',
        'expired',
        'cancelled',
        'rejected'
      ) DEFAULT 'draft'
    `);
    
    console.log('✅ SUCCESS! L\'enum a été mis à jour.\n');
    
    // Vérifier
    const [cols] = await pool.query('SHOW COLUMNS FROM ad_campaigns LIKE "status"');
    console.log('Nouvelle définition:');
    console.log(cols[0].Type);
    console.log('');
    
    // Mettre à jour la campagne ID 1 avec le statut approved
    console.log('🔧 Mise à jour de la campagne ID 1...\n');
    await pool.query('UPDATE ad_campaigns SET status = ?, last_status_change = NOW() WHERE id = 1', ['approved']);
    
    const [campaign] = await pool.query('SELECT id, title, status FROM ad_campaigns WHERE id = 1');
    console.log('✅ Campagne mise à jour:');
    console.log(`   ID: ${campaign[0].id}`);
    console.log(`   Titre: ${campaign[0].title}`);
    console.log(`   Statut: ${campaign[0].status}`);
    console.log('');
    
    console.log('═══════════════════════════════════════════════════════════════\n');
    console.log('🎉 FIX COMPLET!\n');
    console.log('📌 Prochaines étapes:\n');
    console.log('   1. Redémarrez le serveur backend (Ctrl+C puis npm run dev)');
    console.log('   2. Rechargez l\'interface vendeur');
    console.log('   3. Les campagnes devraient maintenant s\'afficher!\n');
    console.log('═══════════════════════════════════════════════════════════════\n');
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    console.error('\nSi l\'erreur persiste, utilisez phpMyAdmin ou MySQL CLI pour exécuter:');
    console.error(`
ALTER TABLE ad_campaigns
MODIFY COLUMN status ENUM(
  'draft','pending','approved','active','paused',
  'completed','expired','cancelled','rejected'
) DEFAULT 'draft';
    `);
  } finally {
    await pool.end();
  }
})();
