const pool = require('./config/database');

// Test de l'API delivery-personnel
async function testDeliveryPersonnelAPI() {
  console.log('🧪 Test de l\'API delivery-personnel...\n');
  
  try {
    // Simuler la requête de l'API
    const deliveryPersonnel = await pool.query(`
      SELECT 
        u.id,
        u.full_name,
        u.email,
        u.phone_number,
        u.created_at,
        COUNT(CASE WHEN d.status IN ('assigned', 'picked_up', 'in_transit') THEN d.id END) as active_deliveries
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      LEFT JOIN deliveries d ON u.id = d.delivery_person_id
      WHERE r.name = 'delivery'
      GROUP BY u.id, u.full_name, u.email, u.phone_number, u.created_at
      ORDER BY u.full_name
    `);
    
    console.log(`📦 Nombre de livreurs trouvés: ${deliveryPersonnel[0].length}\n`);
    
    if (deliveryPersonnel[0].length === 0) {
      console.log('⚠️ Aucun livreur trouvé dans la base de données');
      return;
    }
    
    // Simuler la logique de l'API backend
    const personnelWithAvailability = deliveryPersonnel[0].map(person => {
      const activeDeliveries = person.active_deliveries;
      let availability = 'available';

      if (activeDeliveries >= 5) {
        availability = 'overloaded';
      } else if (activeDeliveries >= 3) {
        availability = 'busy';
      }

      return {
        id: person.id.toString(),
        full_name: person.full_name,
        email: person.email,
        phone_number: person.phone_number,
        active_deliveries: activeDeliveries,
        availability: availability
      };
    });
    
    // Afficher les résultats
    personnelWithAvailability.forEach((person, index) => {
      console.log(`${index + 1}. ${person.full_name}`);
      console.log(`   📞 Téléphone: ${person.phone_number || 'Non renseigné'}`);
      console.log(`   📧 Email: ${person.email || 'Non renseigné'}`);
      console.log(`   🚚 Livraisons actives: ${person.active_deliveries}`);
      console.log(`   📊 Disponibilité: ${person.availability}`);
      console.log('');
    });
    
    // Statistiques
    const available = personnelWithAvailability.filter(p => p.availability === 'available').length;
    const busy = personnelWithAvailability.filter(p => p.availability === 'busy').length;
    const overloaded = personnelWithAvailability.filter(p => p.availability === 'overloaded').length;
    
    console.log('📊 Statistiques:');
    console.log(`   🟢 Disponibles: ${available}`);
    console.log(`   🟠 Occupés: ${busy}`);
    console.log(`   🔴 Surchargés: ${overloaded}`);
    
    // Simuler la réponse API
    const apiResponse = {
      success: true,
      deliveryPersonnel: personnelWithAvailability
    };
    
    console.log('\n📡 Réponse API simulée:');
    console.log(JSON.stringify(apiResponse, null, 2));
    
  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
  } finally {
    // Fermer la connexion
    await pool.end();
  }
}

// Exécuter le test
testDeliveryPersonnelAPI();
