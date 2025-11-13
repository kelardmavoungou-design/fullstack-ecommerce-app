const axios = require('axios');

async function confirmEmail() {
  try {
    const response = await axios.get('http://localhost:4000/api/auth/confirm-email', {
      params: {
        token: '9e0523179ac3b5f72a4856dd273550c300640b108918c8c8f60ecece903d764e',
        userId: 22
      }
    });

    console.log('Email du vendeur confirmé avec succès');

  } catch (error) {
    console.error('Erreur lors de la confirmation de l\'email:', error.response ? error.response.data : error.message);
  }
}

confirmEmail();