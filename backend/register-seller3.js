const axios = require('axios');

async function registerSeller() {
  try {
    const sellerData = {
      full_name: 'Jean Dupont',
      email: 'jean.dupont@example.com',
      password: 'vendeur2024',
      role: 'seller'
    };

    const response = await axios.post('http://localhost:4000/api/auth/register', sellerData);

    console.log('Vendeur inscrit avec succès:', response.data);

    // Credentials pour connexion
    console.log('Identifiants de connexion:');
    console.log('Email: jean.dupont@example.com');
    console.log('Mot de passe: vendeur2024');

  } catch (error) {
    console.error('Erreur lors de l\'inscription du vendeur:', error.response ? error.response.data : error.message);
  }
}

registerSeller();