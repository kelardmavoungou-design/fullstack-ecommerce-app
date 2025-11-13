const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixOrders() {
  try {
    console.log('🔧 Fixing NULL shop_id values in orders table...\n');
    
    // Count NULL shop_id orders using raw SQL
    const nullCountResult = await prisma.$queryRaw`
      SELECT COUNT(*) as count FROM orders WHERE shop_id IS NULL
    `;
    const nullCount = Number(nullCountResult[0].count);
    
    console.log(`Found ${nullCount} orders with NULL shop_id\n`);
    
    if (nullCount === 0) {
      console.log('✅ No NULL shop_id values found. Database is ready for migration.');
      return;
    }
    
    // Get first shop_id to use as default
    const firstShop = await prisma.shop.findFirst({
      select: { id: true, name: true }
    });
    
    if (!firstShop) {
      console.error('❌ Error: No shops found in database. Please create a shop first.');
      process.exit(1);
    }
    
    console.log(`Using shop "${firstShop.name}" (ID: ${firstShop.id}) as default for NULL orders\n`);
    
    // Update orders with NULL shop_id using raw SQL
    await prisma.$executeRaw`
      UPDATE orders SET shop_id = ${firstShop.id} WHERE shop_id IS NULL
    `;
    
    console.log(`✅ Fixed orders with NULL shop_id\n`);
    
    // Verify fix using raw SQL
    const remainingNullResult = await prisma.$queryRaw`
      SELECT COUNT(*) as count FROM orders WHERE shop_id IS NULL
    `;
    const remainingNull = Number(remainingNullResult[0].count);
    
    if (remainingNull === 0) {
      console.log('✅ All orders now have valid shop_id values');
      console.log('✅ Database is ready for Prisma migration');
    } else {
      console.log(`⚠️  Warning: ${remainingNull} orders still have NULL shop_id`);
    }
    
  } catch (error) {
    console.error('❌ Error fixing orders:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

fixOrders();
