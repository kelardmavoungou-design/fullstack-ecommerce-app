const axios = require('axios');

// Login first to get token
async function loginAndCreateProduct() {
  try {
    // Login
    const loginResponse = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'seller2@example.com',
      password: 'seller123'
    });

    const token = loginResponse.data.token || loginResponse.data.accessToken;
    console.log('✅ Connecté avec succès');
    console.log('🔑 Token reçu:', token ? 'Oui' : 'Non');

    // Create product with additional images
    const productData = {
      name: 'Test Produit avec Images Supplémentaires',
      description: 'Ce produit a des images supplémentaires pour tester l\'affichage',
      price: 50000,
      stock: 10,
      category: 'Mode',
      image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      additionalImages: [
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
      ]
    };

    console.log('📤 Envoi des données produit:', JSON.stringify(productData, null, 2));

    // First get the seller's shops
    const shopsResponse = await axios.get('http://localhost:4000/api/seller/shops', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    console.log('🏪 Boutiques du vendeur:', shopsResponse.data);

    if (shopsResponse.data.shops && shopsResponse.data.shops.length > 0) {
      const shopId = shopsResponse.data.shops[0].id;
      console.log('📍 Utilisation de la boutique ID:', shopId);

      const createResponse = await axios.post(`http://localhost:4000/api/seller/shops/${shopId}/products`, productData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('✅ Produit créé avec succès:', createResponse.data);
    } else {
      console.error('❌ Aucune boutique trouvée pour ce vendeur');
    }

    console.log('✅ Produit créé avec succès:', createResponse.data);

  } catch (error) {
    console.error('❌ Erreur:', error.response ? error.response.data : error.message);
  }
}

loginAndCreateProduct();