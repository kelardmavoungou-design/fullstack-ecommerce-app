/**
 * Script de test pour l'assignation et la réassignation de livraisons
 * Ce script teste les nouveaux comportements pour gérer les livraisons déjà assignées
 */

const { assignDeliveryToOrder } = require('./services/deliveryManagementService');

async function testDeliveryAssignment() {
  console.log('🧪 Test des fonctionnalités d\'assignation de livraison');
  console.log('='.repeat(60));

  try {
    // Test 1: Assignation normale (première fois)
    console.log('\n📦 Test 1: Assignation normale');
    console.log('-'.repeat(40));
    
    const orderId = '123'; // Remplacez par un ID de commande existant
    const deliveryPersonId = '456'; // Remplacez par un ID de livreur existant
    const adminId = '789'; // Remplacez par un ID d'admin existant
    
    const result1 = await assignDeliveryToOrder(orderId, deliveryPersonId, adminId, 'Test d\'assignation');
    console.log('Résultat assignation:', JSON.stringify(result1, null, 2));

    // Test 2: Tentative de réassignation au même livreur
    console.log('\n🔄 Test 2: Réassignation au même livreur');
    console.log('-'.repeat(40));
    
    const result2 = await assignDeliveryToOrder(orderId, deliveryPersonId, adminId, 'Test de réassignation au même livreur');
    console.log('Résultat réassignation même livreur:', JSON.stringify(result2, null, 2));

    // Test 3: Réassignation à un autre livreur
    console.log('\n👤 Test 3: Réassignation à un autre livreur');
    console.log('-'.repeat(40));
    
    const newDeliveryPersonId = '999'; // Remplacez par un autre ID de livreur
    const result3 = await assignDeliveryToOrder(orderId, newDeliveryPersonId, adminId, 'Test de réassignation à un autre livreur');
    console.log('Résultat réassignation autre livreur:', JSON.stringify(result3, null, 2));

    console.log('\n✅ Tests terminés avec succès');

  } catch (error) {
    console.error('❌ Erreur lors des tests:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Fonction pour tester l'API directement
async function testAPIEndpoints() {
  console.log('\n🌐 Test des endpoints API');
  console.log('='.repeat(60));

  const baseURL = 'http://localhost:4000/api';
  
  // Vous devrez remplacer ces valeurs par des vraies données de test
  const testData = {
    order_id: '123',
    delivery_person_id: '456',
    notes: 'Test via API'
  };

  try {
    // Test de l'endpoint d'assignation
    console.log('\n📡 Test endpoint /admin/deliveries/assign-to-order');
    console.log('-'.repeat(50));
    
    const response = await fetch(`${baseURL}/admin/deliveries/assign-to-order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer YOUR_TOKEN_HERE' // Remplacez par un vrai token
      },
      body: JSON.stringify(testData)
    });

    const result = await response.json();
    console.log(`Status: ${response.status}`);
    console.log('Réponse:', JSON.stringify(result, null, 2));

    if (response.status === 409 && result.canReassign) {
      console.log('\n🔄 Test de réassignation via endpoint');
      console.log('-'.repeat(50));
      
      const reassignResponse = await fetch(`${baseURL}/admin/deliveries/reassign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer YOUR_TOKEN_HERE'
        },
        body: JSON.stringify({
          order_id: testData.order_id,
          new_delivery_person_id: '999', // Autre livreur
          notes: 'Test de réassignation via API'
        })
      });

      const reassignResult = await reassignResponse.json();
      console.log(`Status: ${reassignResponse.status}`);
      console.log('Réponse réassignation:', JSON.stringify(reassignResult, null, 2));
    }

  } catch (error) {
    console.error('❌ Erreur lors du test API:', error.message);
  }
}

// Instructions d'utilisation
function printInstructions() {
  console.log('\n📋 Instructions d\'utilisation:');
  console.log('='.repeat(60));
  console.log('1. Assurez-vous que le serveur backend est démarré');
  console.log('2. Remplacez les IDs de test par de vrais IDs de votre base de données');
  console.log('3. Remplacez YOUR_TOKEN_HERE par un vrai token d\'authentification');
  console.log('4. Exécutez: node test-delivery-assignment.js');
  console.log('\n💡 Conseils:');
  console.log('- Vérifiez que les commandes et livreurs existent dans la base de données');
  console.log('- Utilisez un token d\'un super admin valide');
  console.log('- Les logs vous montreront le comportement de chaque cas de test');
}

// Exécution des tests
if (require.main === module) {
  printInstructions();
  
  // Décommentez la ligne suivante pour tester les fonctions directement
  // testDeliveryAssignment();
  
  // Décommentez la ligne suivante pour tester les endpoints API
  // testAPIEndpoints();
}

module.exports = {
  testDeliveryAssignment,
  testAPIEndpoints
};
