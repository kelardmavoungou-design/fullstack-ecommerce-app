#!/usr/bin/env node

/**
 * Test rapide pour vérifier que l'approbation du vendeur fonctionne
 */

const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:4000/api';

async function testApprovalSystem() {
  console.log('🧪 Test rapide du système d\'approbation vendeur\n');
  
  try {
    // 1. Se connecter en tant que livreur
    console.log('1. Connexion livreur...');
    const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test-delivery@example.com',
        password: 'password123'
      })
    });
    
    if (!loginResponse.ok) {
      console.log('❌ Échec connexion livreur');
      return;
    }
    
    const loginData = await loginResponse.json();
    const token = loginData.token;
    console.log('✅ Livreur connecté');
    
    // 2. Récupérer les livraisons assignées
    console.log('\n2. Récupération des livraisons...');
    const deliveriesResponse = await fetch(`${BASE_URL}/delivery/assigned`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (!deliveriesResponse.ok) {
      console.log('❌ Échec récupération livraisons');
      return;
    }
    
    const deliveriesData = await deliveriesResponse.json();
    console.log(`✅ ${deliveriesData.deliveries.length} livraison(s) trouvée(s)`);
    
    if (deliveriesData.deliveries.length === 0) {
      console.log('⚠️  Aucune livraison pour tester');
      return;
    }
    
    // 3. Tester la vérification d'approbation pour chaque livraison
    console.log('\n3. Test des vérifications d\'approbation...');
    
    for (const delivery of deliveriesData.deliveries) {
      console.log(`\n📦 Livraison ${delivery.id} (Statut: ${delivery.status})`);
      
      const approvalResponse = await fetch(`${BASE_URL}/delivery/${delivery.id}/check-approval`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (approvalResponse.ok) {
        const approvalData = await approvalResponse.json();
        console.log(`   ✅ API fonctionne - Approuvé: ${approvalData.approved}`);
        console.log(`   📝 Message: ${approvalData.message}`);
        
        // Test de tentative de récupération
        if (!approvalData.approved) {
          console.log('   🚫 Tentative de récupération (doit échouer)...');
          
          const pickupResponse = await fetch(`${BASE_URL}/delivery/status`, {
            method: 'PUT',
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              deliveryId: delivery.id,
              status: 'en_route'
            })
          });
          
          if (!pickupResponse.ok) {
            const errorData = await pickupResponse.json();
            console.log(`   ✅ Récupération bloquée: ${errorData.message}`);
          } else {
            console.log('   ❌ PROBLÈME: Récupération autorisée sans approbation !');
          }
        } else {
          console.log('   ✅ Livraison approuvée - récupération possible');
        }
      } else {
        console.log('   ❌ Erreur API de vérification');
      }
    }
    
    console.log('\n🎯 Test terminé');
    
  } catch (error) {
    console.error('💥 Erreur:', error.message);
  }
}

// Exécuter le test
testApprovalSystem().then(() => {
  console.log('\n🏁 Test rapide terminé');
  process.exit(0);
}).catch(error => {
  console.error('💥 Erreur fatale:', error);
  process.exit(1);
});
