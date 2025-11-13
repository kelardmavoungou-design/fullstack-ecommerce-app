const pool = require('./config/database');

async function deleteAllShopsAndProducts() {
  try {
    console.log('Starting deletion of all shops and products...');

    // Start transaction
    await pool.query('START TRANSACTION');

    try {
      // 1. Delete all order items (references products)
      console.log('Deleting order items...');
      await pool.query('DELETE FROM order_items');

      // 2. Delete all orders (references shops)
      console.log('Deleting orders...');
      await pool.query('DELETE FROM orders');

      // 3. Delete all cart items (references products)
      console.log('Deleting cart items...');
      await pool.query('DELETE FROM cart_items');

      // 4. Delete all carts
      console.log('Deleting carts...');
      await pool.query('DELETE FROM carts');

      // 5. Delete all wishlists (references products)
      console.log('Deleting wishlists...');
      await pool.query('DELETE FROM wishlists');

      // 6. Delete all reviews (references products)
      console.log('Deleting reviews...');
      await pool.query('DELETE FROM reviews');

      // 7. Delete all ad impressions (references campaigns/ads)
      console.log('Deleting ad impressions...');
      await pool.query('DELETE FROM ad_impressions');

      // 8. Delete all ad clicks (references campaigns/ads)
      console.log('Deleting ad clicks...');
      await pool.query('DELETE FROM ad_clicks');

      // 9. Delete all ads (references campaigns)
      console.log('Deleting ads...');
      await pool.query('DELETE FROM ads');

      // 10. Delete all ad campaigns (references shops)
      console.log('Deleting ad campaigns...');
      await pool.query('DELETE FROM ad_campaigns');

      // 11. Delete all delivery product collections (references deliveries/products/shops)
      console.log('Deleting delivery product collections...');
      await pool.query('DELETE FROM delivery_product_collections');

      // 12. Delete all deliveries (references orders)
      console.log('Deleting deliveries...');
      await pool.query('DELETE FROM deliveries');

      // 13. Delete all delivery tracking (references deliveries/orders)
      console.log('Deleting delivery tracking...');
      await pool.query('DELETE FROM delivery_tracking');

      // 14. Delete all notifications (references users)
      console.log('Deleting notifications...');
      await pool.query('DELETE FROM notifications');

      // 15. Delete all commissions (references users)
      console.log('Deleting commissions...');
      await pool.query('DELETE FROM commissions');

      // 16. Delete all refunds (references orders)
      console.log('Deleting refunds...');
      await pool.query('DELETE FROM refunds');

      // 17. Delete all Mtn payments (references orders)
      console.log('Deleting Mtn payments...');
      await pool.query('DELETE FROM mtn_payments');

      // 18. Delete all Airtel payments (references orders)
      console.log('Deleting Airtel payments...');
      await pool.query('DELETE FROM airtel_payments');

      // 19. Delete all payments (references orders)
      console.log('Deleting payments...');
      await pool.query('DELETE FROM payments');

      // 20. Delete all admin reports (references users)
      console.log('Deleting admin reports...');
      await pool.query('DELETE FROM admin_reports');

      // 21. Delete all products (this will cascade from shops, but we do it explicitly)
      console.log('Deleting products...');
      await pool.query('DELETE FROM products');

      // 22. Delete all shops (this will cascade to products, but products are already deleted)
      console.log('Deleting shops...');
      await pool.query('DELETE FROM shops');

      // Commit transaction
      await pool.query('COMMIT');

      console.log('All shops and products deleted successfully!');

    } catch (deleteError) {
      // Rollback on error
      await pool.query('ROLLBACK');
      throw deleteError;
    }

  } catch (error) {
    console.error('Error deleting all shops and products:', error);
    process.exit(1);
  } finally {
    // Close connection
    await pool.end();
  }
}

// Run the function
deleteAllShopsAndProducts();