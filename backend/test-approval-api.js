#!/usr/bin/env node

/**
 * Test rapide de l'API de vérification d'approbation
 */

const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:4000/api';

async function testApprovalAPI() {
  console.log('🧪 Test de l\'API de vérification d\'approbation\n');
  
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
    
    // 3. Tester l'API de vérification d'approbation
    console.log('\n3. Test de l\'API de vérification d\'approbation...');
    
    for (const delivery of deliveriesData.deliveries) {
      console.log(`\n📦 Test livraison ${delivery.id} (Statut: ${delivery.status})`);
      
      const approvalResponse = await fetch(`${BASE_URL}/delivery/${delivery.id}/check-approval`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      console.log(`📡 Statut HTTP: ${approvalResponse.status} ${approvalResponse.statusText}`);
      
      if (approvalResponse.ok) {
        const approvalData = await approvalResponse.json();
        console.log('✅ API fonctionne');
        console.log(`📊 Données:`, JSON.stringify(approvalData, null, 2));
      } else {
        const errorText = await approvalResponse.text();
        console.log('❌ Erreur API:');
        console.log(`   Statut: ${approvalResponse.status}`);
        console.log(`   Message: ${errorText}`);
        
        // Vérifier si c'est une erreur 404 (route non trouvée)
        if (approvalResponse.status === 404) {
          console.log('💡 Solution: Vérifier que la route est bien montée dans server.js');
        }
        
        // Vérifier si c'est une erreur 500 (erreur serveur)
        if (approvalResponse.status === 500) {
          console.log('💡 Solution: Vérifier les logs du serveur backend');
        }
      }
    }
    
    console.log('\n🎯 Test terminé');
    
  } catch (error) {
    console.error('💥 Erreur:', error.message);
  }
}

// Exécuter le test
testApprovalAPI().then(() => {
  console.log('\n🏁 Test API terminé');
  process.exit(0);
}).catch(error => {
  console.error('💥 Erreur fatale:', error);
  process.exit(1);
});
