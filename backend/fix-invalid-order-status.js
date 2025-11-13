const mysql = require('mysql2/promise');

async function fixInvalidOrders() {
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

    // First, check for orders with empty or invalid status
    const [invalidOrders] = await conn.query(`
      SELECT id, buyer_id, shop_id, status, total, is_delivered, created_at
      FROM orders
      WHERE status = '' OR status IS NULL
      ORDER BY id DESC
    `);

    if (invalidOrders.length === 0) {
      console.log('✅ No orders with invalid status found');
      return;
    }

    console.log(`🔧 Found ${invalidOrders.length} orders to fix:`);
    console.log('');

    for (const order of invalidOrders) {
      // Determine the appropriate status based on is_delivered flag
      let newStatus = 'pending';  // Default status
      
      if (order.is_delivered) {
        newStatus = 'delivered';
      }

      console.log(`  Fixing Order ID ${order.id}:`);
      console.log(`    Old status: '${order.status}' (invalid)`);
      console.log(`    New status: '${newStatus}'`);
      console.log(`    Is delivered: ${order.is_delivered ? 'Yes' : 'No'}`);

      // Update the order status
      await conn.query(`
        UPDATE orders
        SET status = ?
        WHERE id = ?
      `, [newStatus, order.id]);

      console.log(`    ✅ Updated`);
      console.log('');
    }

    console.log('');
    console.log('📊 Verifying updates...');
    
    const [remainingInvalid] = await conn.query(`
      SELECT COUNT(*) as count
      FROM orders
      WHERE status = '' OR status IS NULL
    `);

    if (remainingInvalid[0].count === 0) {
      console.log('✅ All orders now have valid statuses');
    } else {
      console.log(`⚠️  Still ${remainingInvalid[0].count} orders with invalid status`);
    }

    // Show updated status distribution
    console.log('');
    console.log('📊 Updated status distribution:');
    const [allStatuses] = await conn.query(`
      SELECT status, COUNT(*) as count
      FROM orders
      GROUP BY status
      ORDER BY count DESC
    `);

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

fixInvalidOrders()
  .then(() => {
    console.log('');
    console.log('🎉 Fix completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('');
    console.error('💥 Fix failed:', error);
    process.exit(1);
  });
