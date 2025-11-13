const { notifyAdminsNewShop } = require('./services/websocketService');

// Test de notification pour nouvelle boutique
async function testShopNotifications() {
  console.log('🧪 Test des notifications de nouvelle boutique...\n');
  
  try {
    // Simuler une nouvelle boutique
    const shopData = {
      id: 999,
      name: 'Boutique Test Electronique',
      sellerName: 'Jean Kouassi',
      description: 'Spécialisée dans la vente d\'appareils électroniques et accessoires',
      category: 'Électronique'
    };
    
    console.log('📦 Données de la boutique test:');
    console.log(JSON.stringify(shopData, null, 2));
    console.log('\n🚀 Envoi de la notification...');
    
    const result = notifyAdminsNewShop(shopData);
    
    if (result) {
      console.log('✅ Notification envoyée avec succès !');
      console.log('📱 Vérifiez le dashboard admin pour voir la notification');
    } else {
      console.log('⚠️ Aucun administrateur connecté pour recevoir la notification');
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

// Exécuter le test
testShopNotifications();
