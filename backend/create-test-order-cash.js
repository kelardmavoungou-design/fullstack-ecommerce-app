const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function createTestOrder() {
  try {
    // Créer une commande avec paiement en espèces
    const order = await prisma.order.create({
      data: {
        buyer_id: 17, // Utilisateur existant
        shop_id: 6, // Boutique existante
        total: 25000,
        payment_method: 'cash_on_delivery',
        shipping_address: 'Test Address, Congo',
        status: 'paid', // Payé mais en espèces
        delivery_latitude: -4.2634,
        delivery_longitude: 15.2429
      }
    });

    console.log('Commande créée:', order);

    // Créer un item de commande
    const orderItem = await prisma.orderItem.create({
      data: {
        order_id: order.id,
        product_id: 35, // Produit existant
        quantity: 1,
        price: 25000
      }
    });

    console.log('Item de commande créé:', orderItem);

    console.log('Commande prête pour assignation de livraison dans le dashboard admin');

  } catch (error) {
    console.error('Erreur lors de la création de la commande test:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestOrder();