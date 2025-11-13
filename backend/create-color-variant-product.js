const mysql = require('mysql2/promise');
require('dotenv').config();

async function createColorVariantProduct() {
  console.log('🎨 CRÉATION D\'UN PRODUIT AVEC VARIANTES COULEUR+IMAGE');
  console.log('==================================================');

  let connection;

  try {
    // Connexion à la base de données
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sombango',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔗 Connecté à la base de données');

    // Récupérer une boutique existante
    const [shops] = await connection.execute(
      'SELECT id, name FROM shops LIMIT 1'
    );

    if (shops.length === 0) {
      throw new Error('Aucune boutique trouvée');
    }

    const shop = shops[0];
    console.log(`✅ Boutique trouvée: ${shop.name} (ID: ${shop.id})`);

    // Créer le produit avec variantes couleur+image
    const productData = {
      name: 'T-Shirt Test Color Variants',
      description: 'T-shirt de test avec variantes couleur et images pour démontrer la fonctionnalité complète.',
      category: 'Mode',
      price: 15000.00,
      stock: 50,
      shop_id: shop.id,
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop', // Image principale
      images: JSON.stringify([
        { color: 'Rouge', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop' },
        { color: 'Bleu', image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400&h=400&fit=crop' },
        { color: 'Vert', image: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop' },
        { color: 'Noir', image: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=400&h=400&fit=crop' },
        { color: 'Blanc', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop&sat=-100' }
      ]),
      variants: JSON.stringify({
        type: 'color_image',
        sizes: ['S', 'M', 'L', 'XL'],
        colors: ['Rouge', 'Bleu', 'Vert', 'Noir', 'Blanc'],
        options: [
          { color: 'Rouge', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop' },
          { color: 'Bleu', image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=400&h=400&fit=crop' },
          { color: 'Vert', image: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop' },
          { color: 'Noir', image: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=400&h=400&fit=crop' },
          { color: 'Blanc', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop&sat=-100' }
        ]
      })
    };

    // Insérer le produit
    const [result] = await connection.execute(
      `INSERT INTO products (
        name, description, category, price, stock, shop_id, image, images, variants, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        productData.name, productData.description, productData.category, productData.price,
        productData.stock, productData.shop_id, productData.image, productData.images, productData.variants
      ]
    );

    const productId = result.insertId;
    console.log(`✅ Produit créé avec succès ! ID: ${productId}`);

    // Vérifier que le produit a été créé correctement
    const [products] = await connection.execute(
      'SELECT id, name, images, variants FROM products WHERE id = ?',
      [productId]
    );

    if (products.length > 0) {
      const product = products[0];
      console.log('\n📦 PRODUIT CRÉÉ AVEC SUCCÈS !');
      console.log('================================');
      console.log(`📦 ID: ${product.id}`);
      console.log(`📦 Nom: ${product.name}`);

      try {
        const images = JSON.parse(product.images);
        console.log(`🖼️ Nombre d'images: ${images.length}`);
        images.forEach((img, idx) => {
          console.log(`   ${idx + 1}. ${img.color}: ${img.image.substring(0, 50)}...`);
        });
      } catch (e) {
        console.log('❌ Erreur parsing images');
      }

      try {
        const variants = JSON.parse(product.variants);
        console.log(`🎨 Nombre de variantes: ${variants.options.length}`);
        variants.options.forEach((variant, idx) => {
          console.log(`   ${idx + 1}. ${variant.color}`);
        });
      } catch (e) {
        console.log('❌ Erreur parsing variants');
      }
    }

    console.log('\n🚀 TESTEZ MAINTENANT !');
    console.log('=======================');
    console.log('1. Allez sur http://localhost:5173');
    console.log('2. Cherchez "T-Shirt Test Color Variants"');
    console.log('3. Cliquez sur l\'image du produit');
    console.log('4. Admirez les variantes couleur+image ! 🎨✨');

  } catch (error) {
    console.error('❌ Erreur lors de la création du produit:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Connexion fermée');
    }
  }
}

// Exécuter la fonction
createColorVariantProduct().catch(console.error);