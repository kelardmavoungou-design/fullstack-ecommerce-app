const mysql = require('mysql2/promise');

(async () => {
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sombango'
  });

  try {
    console.log('Checking status column definition...\n');
    
    const [columns] = await pool.query('SHOW COLUMNS FROM ad_campaigns LIKE "status"');
    console.log('Column definition:', JSON.stringify(columns[0], null, 2));
    
    console.log('\n\nAttempting direct UPDATE with different values...\n');
    
    // Try different status values
    const statuses = ['draft', 'pending', 'active', 'approved', 'rejected', 'paused', 'completed', 'expired', 'cancelled'];
    
    for (const status of statuses) {
      try {
        await pool.query('UPDATE ad_campaigns SET status = ? WHERE id = 1', [status]);
        const [result] = await pool.query('SELECT status FROM ad_campaigns WHERE id = 1');
        console.log(`  ${status}: ${result[0].status === status ? '✅ SUCCESS' : `❌ FAILED (got: "${result[0].status}")`}`);
        
        if (result[0].status === status) {
          console.log(`\n✅ SUCCESS! Status "${status}" works!\n`);
          break;
        }
      } catch (error) {
        console.log(`  ${status}: ❌ ERROR - ${error.message}`);
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
})();
