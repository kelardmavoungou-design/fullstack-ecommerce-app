const mysql = require('mysql2/promise');

// Configuration de la base de données
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sombango',
  port: process.env.DB_PORT || 3306,
};

async function addMultipleImagesToProduct() {
  let connection;

  try {
    console.log('🔗 Connexion à la base de données...');
    connection = await mysql.createConnection(dbConfig);

    // Trouver le produit de test avec des variantes
    const [products] = await connection.execute(
      'SELECT id, name FROM products WHERE name LIKE ? LIMIT 1',
      ['%T-Shirt Premium Test avec Variantes%']
    );

    if (products.length === 0) {
      console.log('❌ Produit de test non trouvé');
      return;
    }

    const productId = products[0].id;
    console.log(`📦 Produit trouvé: ${products[0].name} (ID: ${productId})`);


    // Créer plusieurs variantes de couleur pour ce produit (couleur + image)
    const colorVariants = [
      { color: 'Rouge', image: 'tshirt-rouge.jpg' },
      { color: 'Vert', image: 'tshirt-vert.jpg' },
      { color: 'Bleu', image: 'tshirt-bleu.jpg' },
      { color: 'Marron', image: 'tshirt-marron.jpg' },
      { color: 'Noir', image: 'tshirt-noir.jpg' },
      { color: 'Blanc', image: 'tshirt-blanc.jpg' },
      { color: 'Gris', image: 'tshirt-gris.jpg' },
      { color: 'Jaune', image: 'tshirt-jaune.jpg' }
    ];

    // Convertir en JSON pour stocker dans la base de données
    const imagesJson = JSON.stringify(colorVariants);

    // Mettre à jour le produit avec les nouvelles variantes couleur-image
    await connection.execute(
      'UPDATE products SET images = ? WHERE id = ?',
      [imagesJson, productId]
    );

    console.log('✅ Variantes couleur-image ajoutées au produit avec succès!');
    console.log('🖼️ Variantes ajoutées:', colorVariants.length);
    console.log('📋 Liste des variantes:', colorVariants);

    // Vérifier que la mise à jour a fonctionné
    const [updatedProduct] = await connection.execute(
      'SELECT id, name, images FROM products WHERE id = ?',
      [productId]
    );

    if (updatedProduct.length > 0) {
      const images = JSON.parse(updatedProduct[0].images || '[]');
      console.log('🔍 Vérification - Images dans la base:', images.length);
    }

  } catch (error) {
    console.error('❌ Erreur lors de l\'ajout des images:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Connexion fermée');
    }
  }
}

// Exécuter le script
addMultipleImagesToProduct().then(() => {
  console.log('🎉 Script terminé');
  process.exit(0);
}).catch((error) => {
  console.error('💥 Erreur fatale:', error);
  process.exit(1);
});