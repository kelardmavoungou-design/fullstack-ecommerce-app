             const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createDeliveryUser() {
  try {
    console.log('Creating delivery user and test data...');

    // Create roles directly if they don't exist
    const rolesData = [
      { name: 'buyer' },
      { name: 'seller' },
      { name: 'superadmin' },
      { name: 'delivery' }
    ];

    for (const roleData of rolesData) {
      try {
        await prisma.role.create({ data: roleData });
        console.log(`✅ Created role: ${roleData.name}`);
      } catch (error) {
        if (error.code === 'P2002') {
          console.log(`ℹ️ Role ${roleData.name} already exists`);
        } else {
          console.log(`⚠️ Error creating role ${roleData.name}:`, error.message);
        }
      }
    }

    // Get the delivery role
    const deliveryRole = await prisma.role.findUnique({
      where: { name: 'delivery' }
    });

    console.log('🔍 Looking for delivery role...');

    if (!deliveryRole) {
      console.error('❌ Could not create or find delivery role');
      console.log('Available roles:', await prisma.role.findMany());
      return;
    }

    console.log('✅ Found delivery role:', deliveryRole.name);

    // Create delivery user
    const deliveryPassword = await bcrypt.hash('delivery123', 10);
    let deliveryUser;

    try {
      deliveryUser = await prisma.user.create({
        data: {
          full_name: 'Test Delivery',
          email: 'delivery@test.com',
          phone_number: '+2250123456789',
          password_hash: deliveryPassword,
          role_id: deliveryRole.id,
          is_verified: true,
        },
      });
      console.log('✅ Created delivery user:', deliveryUser.email);
    } catch (error) {
      if (error.code === 'P2002') {
        console.log('ℹ️ Delivery user already exists, fetching existing user...');
        deliveryUser = await prisma.user.findUnique({
          where: { email: 'delivery@test.com' }
        });
      } else {
        console.error('❌ Error creating delivery user:', error);
        return;
      }
    }

    console.log('✅ Delivery user created:', deliveryUser.email);

    // Get a seller and buyer for test orders
    const seller = await prisma.user.findFirst({
      where: {
        role: { name: 'seller' }
      },
      include: { shops: true }
    });

    const buyer = await prisma.user.findFirst({
      where: {
        role: { name: 'buyer' }
      }
    });

    if (!seller || !buyer) {
      console.error('❌ Seller or buyer not found. Creating basic test users...');

      // Create a basic buyer user
      const buyerPassword = await bcrypt.hash('buyer123', 10);
      const testBuyer = await prisma.user.create({
        data: {
          full_name: 'Test Buyer',
          email: 'buyer@test.com',
          phone_number: '+2250123456789',
          password_hash: buyerPassword,
          role_id: await prisma.role.findUnique({ where: { name: 'buyer' } }).then(r => r?.id),
          is_verified: true,
        },
      });

      // Create a basic seller user
      const sellerPassword = await bcrypt.hash('seller123', 10);
      const testSeller = await prisma.user.create({
        data: {
          full_name: 'Test Seller',
          email: 'seller@test.com',
          phone_number: '+2250123456788',
          password_hash: sellerPassword,
          role_id: await prisma.role.findUnique({ where: { name: 'seller' } }).then(r => r?.id),
          is_verified: true,
        },
      });

      console.log('✅ Created test buyer and seller');

      // Create a shop for the seller
      const shop = await prisma.shop.create({
        data: {
          seller_id: testSeller.id,
          name: 'Test Shop',
          description: 'A test shop for delivery testing',
          is_active: true,
        },
      });

      console.log('✅ Created test shop:', shop.name);

      // Create some test products
      const testProducts = [
        {
          shop_id: shop.id,
          name: 'Test Product 1',
          description: 'Test product for delivery',
          price: 10000.00,
          stock: 10,
          category: 'Test',
          image: 'https://via.placeholder.com/300x300'
        },
        {
          shop_id: shop.id,
          name: 'Test Product 2',
          description: 'Another test product for delivery',
          price: 15000.00,
          stock: 5,
          category: 'Test',
          image: 'https://via.placeholder.com/300x300'
        },
        {
          shop_id: shop.id,
          name: 'Test Product 3',
          description: 'Third test product for delivery',
          price: 20000.00,
          stock: 8,
          category: 'Test',
          image: 'https://via.placeholder.com/300x300'
        }
      ];

      for (const productData of testProducts) {
        await prisma.product.create({ data: productData });
      }

      console.log('✅ Created 3 test products');

      return { deliveryUser, shop: shop, products: testProducts };
    }

    if (seller.shops.length === 0) {
      console.log('ℹ️ Seller has no shops, creating one...');
      const shop = await prisma.shop.create({
        data: {
          seller_id: seller.id,
          name: 'Test Shop',
          description: 'A test shop for delivery testing',
          is_active: true,
        },
      });
      console.log('✅ Created shop:', shop.name);
    }

    const shop = seller.shops[0] || await prisma.shop.create({
      data: {
        seller_id: seller.id,
        name: 'Test Shop',
        description: 'A test shop for delivery testing',
        is_active: true,
      },
    });

    console.log('✅ Using shop:', shop.name);

    // Get some products from the shop
    let products = await prisma.product.findMany({
      where: { shop_id: shop.id },
      take: 3
    });

    // If no products exist, create some
    if (products.length === 0) {
      console.log('ℹ️ No products found, creating test products...');
      const testProducts = [
        {
          shop_id: shop.id,
          name: 'Test Product 1',
          description: 'Test product for delivery',
          price: 10000.00,
          stock: 10,
          category: 'Test',
          image: 'https://via.placeholder.com/300x300'
        },
        {
          shop_id: shop.id,
          name: 'Test Product 2',
          description: 'Another test product for delivery',
          price: 15000.00,
          stock: 5,
          category: 'Test',
          image: 'https://via.placeholder.com/300x300'
        }
      ];

      for (const productData of testProducts) {
        await prisma.product.create({ data: productData });
      }

      products = await prisma.product.findMany({
        where: { shop_id: shop.id },
        take: 3
      });

      console.log(`✅ Created and found ${products.length} products`);
    } else {
      console.log(`✅ Found ${products.length} existing products in shop`);
    }

    // Create test orders with deliveries
    for (let i = 1; i <= 2; i++) {
      // Create order
      const order = await prisma.order.create({
        data: {
          buyer_id: buyer.id,
          shop_id: shop.id,
          total: products.reduce((sum, p) => sum + parseFloat(p.price.toString()), 0),
          payment_method: 'cash_on_delivery',
          shipping_address: `Test Address ${i}, Pointe-Noire, République du Congo`,
          delivery_code: `DEL${Date.now()}${i}`,
          status: 'paid',
          items: {
            create: products.map(product => ({
              product_id: product.id,
              quantity: 1,
              price: parseFloat(product.price.toString())
            }))
          }
        },
        include: {
          items: true
        }
      });

      console.log(`✅ Created order #${order.id} with ${order.items.length} items`);

      // Create delivery assigned to our delivery user
      const delivery = await prisma.delivery.create({
        data: {
          order_id: order.id,
          delivery_person_id: deliveryUser.id,
          status: 'en_attente',
          assigned_at: new Date(),
          notes: `Test delivery ${i} - Please deliver to customer`,
          total_products: order.items.length,
          collected_products: 0,
          progress: 0,
          validation_code: `VAL${Date.now()}${i}`,
          is_gps_active: false
        }
      });

      console.log(`✅ Created delivery #${delivery.id} assigned to ${deliveryUser.full_name}`);
    }

    console.log('\n🎉 Test data created successfully!');
    console.log('\n📋 Login credentials:');
    console.log('Email: delivery@test.com');
    console.log('Password: delivery123');
    console.log('\n📦 You should now have 2 test deliveries assigned to this user');

    return { deliveryUser, shop, products };

  } catch (error) {
    console.error('❌ Error creating delivery user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createDeliveryUser();