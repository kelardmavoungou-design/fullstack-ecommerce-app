const { notifySellerNewOrder, notifySellerOrderStatusChange } = require('./services/websocketService');

// Test des notifications vendeur
console.log('🧪 Test du système de notifications vendeur...\n');

// Simuler une nouvelle commande
const testOrderData = {
  orderId: 'TEST-001',
  buyerName: 'Jean Dupont',
  shopName: 'Boutique Test',
  total: 25000,
  items: [
    { productId: 1, productName: 'Produit Test 1', quantity: 2, price: 10000 },
    { productId: 2, productName: 'Produit Test 2', quantity: 1, price: 5000 }
  ],
  paymentMethod: 'mobile_money',
  timestamp: new Date().toISOString()
};

// Simuler un changement de statut
const testStatusChangeData = {
  orderId: 'TEST-001',
  status: 'en_cours',
  buyerName: 'Jean Dupont',
  shopName: 'Boutique Test',
  timestamp: new Date().toISOString()
};

console.log('📦 Test notification nouvelle commande...');
const result1 = notifySellerNewOrder('seller-123', testOrderData);
console.log('Résultat:', result1 ? '✅ Succès' : '❌ Échec');

console.log('\n📦 Test notification changement de statut...');
const result2 = notifySellerOrderStatusChange('seller-123', testStatusChangeData);
console.log('Résultat:', result2 ? '✅ Succès' : '❌ Échec');

console.log('\n🎉 Tests terminés !');
console.log('\n💡 Note: Les notifications ne seront visibles que si un vendeur est connecté avec l\'ID "seller-123"');
console.log('💡 Pour tester en conditions réelles, connectez-vous au dashboard vendeur et créez une commande');
