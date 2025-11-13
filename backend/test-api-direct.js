const express = require('express');
const { getDeliveryPersonnelWithWorkload } = require('./services/deliveryManagementService');

// Test direct de l'API sans serveur
async function testAPIDirect() {
  console.log('🧪 Test direct de l\'API delivery-personnel...\n');
  
  try {
    const result = await getDeliveryPersonnelWithWorkload();
    
    console.log('📊 Résultat de getDeliveryPersonnelWithWorkload:');
    console.log('Success:', result.success);
    
    if (result.success) {
      console.log('Nombre de livreurs:', result.deliveryPersonnel?.length || 0);
      console.log('Données complètes:', JSON.stringify(result, null, 2));
    } else {
      console.log('Erreur:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  }
}

// Exécuter le test
testAPIDirect();
