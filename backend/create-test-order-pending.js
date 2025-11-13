const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createTestOrderPending() {
  try {
    // Créer une commande avec statut pending (non payée)
    const order = await prisma.order.create({
      data: {
        buyer_id: 17, // Utilisateur existant
        shop_id: 6, // Boutique existante
        total: 15000,
        payment_method: 'mobile_money',
        shipping_address: 'Pending Order Address, Congo',
        status: 'pending', // Non payée
        delivery_latitude: -4.2634,
        delivery_longitude: 15.2429
      }
    });

    console.log('Commande pending créée:', order);

    // Créer un item de commande
    const orderItem = await prisma.orderItem.create({
      data: {
        order_id: order.id,
        product_id: 35, // Produit existant
        quantity: 1,
        price: 15000
      }
    });

    console.log('Item de commande créé:', orderItem);

    console.log('Commande pending prête pour assignation de livraison dans le dashboard admin');

  } catch (error) {
    console.error('Erreur lors de la création de la commande test pending:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestOrderPending();