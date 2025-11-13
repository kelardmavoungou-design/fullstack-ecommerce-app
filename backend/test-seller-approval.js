#!/usr/bin/env node

/**
 * Script de test pour valider le système d'approbation du vendeur
 * 
 * Ce script teste :
 * 1. Création d'une commande
 * 2. Assignation d'un livreur
 * 3. Tentative de récupération sans approbation (doit échouer)
 * 4. Approbation du vendeur
 * 5. Récupération après approbation (doit réussir)
 */

const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:4000/api';

// Configuration pour les tests
const TEST_CONFIG = {
  sellerEmail: 'test-seller@example.com',
  sellerPassword: 'password123',
  deliveryEmail: 'test-delivery@example.com', 
  deliveryPassword: 'password123',
  buyerEmail: 'test-buyer@example.com',
  buyerPassword: 'password123'
};

let sellerToken = null;
let deliveryToken = null;
let buyerToken = null;
let testOrderId = null;
let testDeliveryId = null;

// Fonction utilitaire pour faire des requêtes authentifiées
async function authenticatedRequest(url, options = {}, token) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  
  return fetch(url, {
    ...options,
    headers
  });
}

// Test 1: Connexion des utilisateurs
async function loginUsers() {
  console.log('🔐 Test 1: Connexion des utilisateurs');
  
  try {
    // Connexion vendeur
    const sellerResponse = await authenticatedRequest(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: TEST_CONFIG.sellerEmail,
        password: TEST_CONFIG.sellerPassword
      })
    });
    
    if (sellerResponse.ok) {
      const sellerData = await sellerResponse.json();
      sellerToken = sellerData.token;
      console.log('✅ Vendeur connecté');
    } else {
      console.log('❌ Échec connexion vendeur');
      return false;
    }
    
    // Connexion livreur
    const deliveryResponse = await authenticatedRequest(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: TEST_CONFIG.deliveryEmail,
        password: TEST_CONFIG.deliveryPassword
      })
    });
    
    if (deliveryResponse.ok) {
      const deliveryData = await deliveryResponse.json();
      deliveryToken = deliveryData.token;
      console.log('✅ Livreur connecté');
    } else {
      console.log('❌ Échec connexion livreur');
      return false;
    }
    
    // Connexion acheteur
    const buyerResponse = await authenticatedRequest(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({
        email: TEST_CONFIG.buyerEmail,
        password: TEST_CONFIG.buyerPassword
      })
    });
    
    if (buyerResponse.ok) {
      const buyerData = await buyerResponse.json();
      buyerToken = buyerData.token;
      console.log('✅ Acheteur connecté');
    } else {
      console.log('❌ Échec connexion acheteur');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('❌ Erreur lors de la connexion:', error.message);
    return false;
  }
}

// Test 2: Créer une commande test
async function createTestOrder() {
  console.log('\n📦 Test 2: Création d\'une commande test');
  
  try {
    const orderData = {
      shop_id: 1, // ID de la boutique du vendeur
      items: [
        {
          product_id: 1,
          quantity: 2
        }
      ],
      shipping_address: '123 Rue Test, Brazzaville',
      payment_method: 'mobile_money'
    };
    
    const response = await authenticatedRequest(`${BASE_URL}/buyer/orders`, {
      method: 'POST',
      body: JSON.stringify(orderData)
    }, buyerToken);
    
    if (response.ok) {
      const orderResult = await response.json();
      testOrderId = orderResult.order.id;
      console.log(`✅ Commande créée avec ID: ${testOrderId}`);
      return true;
    } else {
      const error = await response.json();
      console.log('❌ Échec création commande:', error.message);
      return false;
    }
  } catch (error) {
    console.error('❌ Erreur lors de la création de commande:', error.message);
    return false;
  }
}

// Test 3: Assigner un livreur (simulation admin)
async function assignDelivery() {
  console.log('\n🚚 Test 3: Assignation d\'un livreur');
  
  try {
    const assignmentData = {
      order_id: testOrderId,
      delivery_person_id: 1, // ID du livreur
      notes: 'Test d\'assignation pour validation approbation'
    };
    
    const response = await authenticatedRequest(`${BASE_URL}/admin/deliveries/assign`, {
      method: 'POST',
      body: JSON.stringify(assignmentData)
    }, sellerToken); // Utiliser le token vendeur comme admin pour le test
    
    if (response.ok) {
      const assignmentResult = await response.json();
      testDeliveryId = assignmentResult.delivery?.id;
      console.log(`✅ Livreur assigné, ID livraison: ${testDeliveryId}`);
      console.log(`📊 Statut livraison: ${assignmentResult.delivery?.status}`);
      return true;
    } else {
      const error = await response.json();
      console.log('❌ Échec assignation:', error.message);
      return false;
    }
  } catch (error) {
    console.error('❌ Erreur lors de l\'assignation:', error.message);
    return false;
  }
}

// Test 4: Tentative de récupération sans approbation
async function testPickupWithoutApproval() {
  console.log('\n🚫 Test 4: Tentative de récupération sans approbation');
  
  try {
    const response = await authenticatedRequest(`${BASE_URL}/delivery/status`, {
      method: 'PUT',
      body: JSON.stringify({
        deliveryId: testDeliveryId,
        status: 'en_route'
      })
    }, deliveryToken);
    
    if (!response.ok) {
      const error = await response.json();
      console.log('✅ Récupération bloquée (attendu):', error.message);
      return true;
    } else {
      console.log('❌ Récupération autorisée sans approbation (non attendu)');
      return false;
    }
  } catch (error) {
    console.error('❌ Erreur lors du test:', error.message);
    return false;
  }
}

// Test 5: Vérifier les approbations en attente
async function checkPendingApprovals() {
  console.log('\n📋 Test 5: Vérification des approbations en attente');
  
  try {
    const response = await authenticatedRequest(`${BASE_URL}/seller/approvals/pending`, {
      method: 'GET'
    }, sellerToken);
    
    if (response.ok) {
      const data = await response.json();
      console.log(`✅ ${data.data.length} approbation(s) en attente trouvée(s)`);
      
      if (data.data.length > 0) {
        console.log(`📦 Produit à approuver: ${data.data[0].product.name}`);
        return data.data[0].id; // Retourner l'ID de la première approbation
      }
    } else {
      const error = await response.json();
      console.log('❌ Erreur récupération approbations:', error.message);
    }
    return null;
  } catch (error) {
    console.error('❌ Erreur lors de la vérification:', error.message);
    return null;
  }
}

// Test 6: Approuver le produit
async function approveProduct(collectionId) {
  console.log('\n✅ Test 6: Approbation du produit');
  
  try {
    const response = await authenticatedRequest(`${BASE_URL}/seller/approvals/approve`, {
      method: 'POST',
      body: JSON.stringify({
        collectionId: collectionId,
        approved: true
      })
    }, sellerToken);
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Produit approuvé:', result.message);
      return true;
    } else {
      const error = await response.json();
      console.log('❌ Échec approbation:', error.message);
      return false;
    }
  } catch (error) {
    console.error('❌ Erreur lors de l\'approbation:', error.message);
    return false;
  }
}

// Test 7: Récupération après approbation
async function testPickupAfterApproval() {
  console.log('\n🚀 Test 7: Récupération après approbation');
  
  try {
    const response = await authenticatedRequest(`${BASE_URL}/delivery/status`, {
      method: 'PUT',
      body: JSON.stringify({
        deliveryId: testDeliveryId,
        status: 'en_route'
      })
    }, deliveryToken);
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Récupération autorisée après approbation:', result.message);
      return true;
    } else {
      const error = await response.json();
      console.log('❌ Échec récupération après approbation:', error.message);
      return false;
    }
  } catch (error) {
    console.error('❌ Erreur lors de la récupération:', error.message);
    return false;
  }
}

// Test 8: Vérifier l'API de vérification d'approbation
async function testApprovalCheckAPI() {
  console.log('\n🔍 Test 8: Test de l\'API de vérification d\'approbation');
  
  try {
    const response = await authenticatedRequest(`${BASE_URL}/delivery/${testDeliveryId}/check-approval`, {
      method: 'GET'
    }, deliveryToken);
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ API de vérification fonctionne:', result.message);
      console.log(`📊 Approuvé: ${result.approved}`);
      return true;
    } else {
      const error = await response.json();
      console.log('❌ Erreur API vérification:', error.message);
      return false;
    }
  } catch (error) {
    console.error('❌ Erreur lors de la vérification:', error.message);
    return false;
  }
}

// Fonction principale de test
async function runTests() {
  console.log('🧪 DÉMARRAGE DES TESTS DU SYSTÈME D\'APPROBATION VENDEUR\n');
  
  const results = {
    loginUsers: false,
    createOrder: false,
    assignDelivery: false,
    pickupWithoutApproval: false,
    checkApprovals: false,
    approveProduct: false,
    pickupAfterApproval: false,
    checkAPI: false
  };
  
  try {
    // Exécuter les tests dans l'ordre
    results.loginUsers = await loginUsers();
    if (!results.loginUsers) return;
    
    results.createOrder = await createTestOrder();
    if (!results.createOrder) return;
    
    results.assignDelivery = await assignDelivery();
    if (!results.assignDelivery) return;
    
    results.pickupWithoutApproval = await testPickupWithoutApproval();
    
    const collectionId = await checkPendingApprovals();
    results.checkApprovals = collectionId !== null;
    
    if (collectionId) {
      results.approveProduct = await approveProduct(collectionId);
      if (results.approveProduct) {
        results.pickupAfterApproval = await testPickupAfterApproval();
      }
    }
    
    results.checkAPI = await testApprovalCheckAPI();
    
    // Résumé des tests
    console.log('\n📊 RÉSUMÉ DES TESTS');
    console.log('==================');
    Object.entries(results).forEach(([test, passed]) => {
      const status = passed ? '✅' : '❌';
      const testName = test.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
      console.log(`${status} ${testName}`);
    });
    
    const passedTests = Object.values(results).filter(Boolean).length;
    const totalTests = Object.keys(results).length;
    
    console.log(`\n🎯 Résultat: ${passedTests}/${totalTests} tests réussis`);
    
    if (passedTests === totalTests) {
      console.log('🎉 TOUS LES TESTS SONT PASSÉS ! Le système d\'approbation fonctionne correctement.');
    } else {
      console.log('⚠️  Certains tests ont échoué. Vérifiez la configuration et les données de test.');
    }
    
  } catch (error) {
    console.error('💥 Erreur fatale lors des tests:', error);
  }
}

// Exécuter les tests si le script est appelé directement
if (require.main === module) {
  runTests().then(() => {
    console.log('\n🏁 Tests terminés');
    process.exit(0);
  }).catch(error => {
    console.error('💥 Erreur:', error);
    process.exit(1);
  });
}

module.exports = { runTests };
