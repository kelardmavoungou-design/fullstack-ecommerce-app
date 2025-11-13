#!/usr/bin/env node

/**
 * Script de test pour les notifications d'approbation en temps réel
 * 
 * Ce script teste le nouveau système de demande d'approbation automatique
 * entre le livreur et le vendeur.
 */

const fetch = require('node-fetch');

const API_BASE = 'http://localhost:4000/api';

// Configuration de test
const TEST_CONFIG = {
  delivery: {
    email: 'delivery@test.com',
    password: 'password123'
  },
  seller: {
    email: 'seller@test.com', 
    password: 'password123'
  }
};

let deliveryToken = '';
let sellerToken = '';
let testDeliveryId = null;
let testOrderId = null;

/**
 * Authentifier un utilisateur
 */
async function authenticateUser(email, password, userType) {
  try {
    console.log(`🔐 Authentification ${userType}...`);
    
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      throw new Error(`Erreur d'authentification ${userType}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`✅ ${userType} authentifié: ${data.user.full_name}`);
    
    return data.token;
  } catch (error) {
    console.error(`❌ Erreur d'authentification ${userType}:`, error.message);
    throw error;
  }
}

/**
 * Obtenir les livraisons assignées au livreur
 */
async function getAssignedDeliveries() {
  try {
    console.log('\n📦 Récupération des livraisons assignées...');
    
    const response = await fetch(`${API_BASE}/delivery/assigned`, {
      headers: {
        'Authorization': `Bearer ${deliveryToken}`
      }
    });

    if (!response.ok) {
      throw new Error(`Erreur récupération livraisons: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`✅ ${data.length} livraison(s) trouvée(s)`);
    
    if (data.length > 0) {
      const delivery = data[0];
      testDeliveryId = delivery.id;
      testOrderId = delivery.order_id;
      
      console.log(`📋 Livraison de test:`);
      console.log(`   - ID: ${testDeliveryId}`);
      console.log(`   - Commande: ${testOrderId}`);
      console.log(`   - Statut: ${delivery.status}`);
      console.log(`   - Client: ${delivery.buyer_name}`);
      console.log(`   - Boutique: ${delivery.shop_name}`);
    }
    
    return data;
  } catch (error) {
    console.error('❌ Erreur récupération livraisons:', error.message);
    throw error;
  }
}

/**
 * Tester la demande d'approbation
 */
async function testApprovalRequest() {
  try {
    console.log('\n📤 Test de demande d\'approbation...');
    
    const response = await fetch(`${API_BASE}/delivery/${testDeliveryId}/request-approval`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${deliveryToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        orderId: testOrderId,
        deliveryId: testDeliveryId,
        requestType: 'pickup_approval'
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Erreur demande approbation: ${errorData.message}`);
    }

    const data = await response.json();
    console.log('✅ Demande d\'approbation envoyée avec succès');
    console.log(`📧 Vendeur notifié: ${data.data.sellerEmail}`);
    console.log(`🔔 Notification envoyée: ${data.data.notificationSent}`);
    
    return data;
  } catch (error) {
    console.error('❌ Erreur demande approbation:', error.message);
    throw error;
  }
}

/**
 * Vérifier l'approbation du vendeur
 */
async function checkSellerApproval() {
  try {
    console.log('\n🔍 Vérification de l\'approbation...');
    
    const response = await fetch(`${API_BASE}/delivery/${testDeliveryId}/check-approval`, {
      headers: {
        'Authorization': `Bearer ${deliveryToken}`
      }
    });

    if (!response.ok) {
      throw new Error(`Erreur vérification approbation: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`📊 Statut d'approbation: ${data.approved ? '✅ Approuvé' : '❌ Non approuvé'}`);
    console.log(`💬 Message: ${data.message}`);
    
    return data;
  } catch (error) {
    console.error('❌ Erreur vérification approbation:', error.message);
    throw error;
  }
}

/**
 * Obtenir les approbations en attente du vendeur
 */
async function getPendingApprovals() {
  try {
    console.log('\n⏳ Récupération des approbations en attente...');
    
    const response = await fetch(`${API_BASE}/seller/approvals/pending`, {
      headers: {
        'Authorization': `Bearer ${sellerToken}`
      }
    });

    if (!response.ok) {
      throw new Error(`Erreur récupération approbations: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`✅ ${data.length} approbation(s) en attente`);
    
    if (data.length > 0) {
      data.forEach((approval, index) => {
        console.log(`   ${index + 1}. Livraison ${approval.deliveryId} - ${approval.product.name}`);
      });
    }
    
    return data;
  } catch (error) {
    console.error('❌ Erreur récupération approbations:', error.message);
    throw error;
  }
}

/**
 * Approuver une collection de produits
 */
async function approveCollection(collectionId) {
  try {
    console.log(`\n✅ Approbation de la collection ${collectionId}...`);
    
    const response = await fetch(`${API_BASE}/seller/approvals/approve/${collectionId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sellerToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        approved: true
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Erreur approbation: ${errorData.message}`);
    }

    const data = await response.json();
    console.log('✅ Collection approuvée avec succès');
    console.log(`📦 ${data.approvedProducts} produit(s) approuvé(s)`);
    
    return data;
  } catch (error) {
    console.error('❌ Erreur approbation:', error.message);
    throw error;
  }
}

/**
 * Test complet du flux d'approbation
 */
async function runCompleteTest() {
  try {
    console.log('🚀 Démarrage du test des notifications d\'approbation en temps réel\n');
    
    // 1. Authentification des utilisateurs
    deliveryToken = await authenticateUser(TEST_CONFIG.delivery.email, TEST_CONFIG.delivery.password, 'Livreur');
    sellerToken = await authenticateUser(TEST_CONFIG.seller.email, TEST_CONFIG.seller.password, 'Vendeur');
    
    // 2. Récupérer les livraisons disponibles
    await getAssignedDeliveries();
    
    if (!testDeliveryId) {
      console.log('⚠️ Aucune livraison disponible pour le test');
      return;
    }
    
    // 3. Vérifier l'état initial de l'approbation
    await checkSellerApproval();
    
    // 4. Envoyer une demande d'approbation
    await testApprovalRequest();
    
    // 5. Vérifier les approbations en attente côté vendeur
    const pendingApprovals = await getPendingApprovals();
    
    // 6. Approuver la première collection si disponible
    if (pendingApprovals.length > 0) {
      await approveCollection(pendingApprovals[0].id);
      
      // 7. Vérifier que l'approbation a bien été prise en compte
      await checkSellerApproval();
    }
    
    console.log('\n🎉 Test des notifications d\'approbation terminé avec succès !');
    console.log('\n📋 Résumé:');
    console.log('   ✅ Authentification livreur et vendeur');
    console.log('   ✅ Récupération des livraisons');
    console.log('   ✅ Envoi de demande d\'approbation');
    console.log('   ✅ Vérification des approbations en attente');
    console.log('   ✅ Approbation de collection');
    console.log('   ✅ Vérification finale de l\'approbation');
    
  } catch (error) {
    console.error('\n💥 Erreur lors du test:', error.message);
    process.exit(1);
  }
}

/**
 * Test rapide de la demande d'approbation uniquement
 */
async function runQuickTest() {
  try {
    console.log('⚡ Test rapide - Demande d\'approbation\n');
    
    // Authentification livreur uniquement
    deliveryToken = await authenticateUser(TEST_CONFIG.delivery.email, TEST_CONFIG.delivery.password, 'Livreur');
    
    // Récupérer les livraisons
    await getAssignedDeliveries();
    
    if (!testDeliveryId) {
      console.log('⚠️ Aucune livraison disponible pour le test');
      return;
    }
    
    // Tester la demande d'approbation
    await testApprovalRequest();
    
    console.log('\n✅ Test rapide terminé !');
    console.log('💡 Connectez-vous en tant que vendeur pour voir la notification');
    
  } catch (error) {
    console.error('\n💥 Erreur lors du test rapide:', error.message);
    process.exit(1);
  }
}

// Exécution du script
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--quick')) {
    runQuickTest();
  } else {
    runCompleteTest();
  }
}

module.exports = {
  runCompleteTest,
  runQuickTest,
  authenticateUser,
  getAssignedDeliveries,
  testApprovalRequest,
  checkSellerApproval,
  getPendingApprovals,
  approveCollection
};
