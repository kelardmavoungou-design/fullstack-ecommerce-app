const mysql = require('mysql2/promise');

async function checkInvalidOrders() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'sombango'
    });

    console.log('🔌 Connected to database');
    console.log('');

    // Check for orders with empty or invalid status
    const [invalidOrders] = await conn.query(`
      SELECT id, buyer_id, shop_id, status, total, created_at
      FROM orders
      WHERE status = '' OR status IS NULL
      ORDER BY id DESC
    `);

    if (invalidOrders.length > 0) {
      console.log(`❌ Found ${invalidOrders.length} orders with invalid status:`);
      console.log('');
      invalidOrders.forEach(order => {
        console.log(`  Order ID: ${order.id}`);
        console.log(`  Status: '${order.status}' (invalid)`);
        console.log(`  Created: ${order.created_at}`);
        console.log(`  Total: ${order.total} F CFA`);
        console.log('  ---');
      });
    } else {
      console.log('✅ No orders with invalid status found');
    }

    console.log('');
    console.log('📊 Checking all order statuses...');
    
    const [allStatuses] = await conn.query(`
      SELECT status, COUNT(*) as count
      FROM orders
      GROUP BY status
      ORDER BY count DESC
    `);

    console.log('');
    console.log('Current status distribution:');
    allStatuses.forEach(row => {
      console.log(`  ${row.status || '(empty)'}: ${row.count} orders`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    if (conn) {
      await conn.end();
      console.log('');
      console.log('🔌 Database connection closed');
    }
  }
}

checkInvalidOrders()
  .then(() => {
    console.log('');
    console.log('✅ Check completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('');
    console.error('💥 Check failed:', error);
    process.exit(1);
  });
