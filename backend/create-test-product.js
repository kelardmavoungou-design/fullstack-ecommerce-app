const pool = require('./config/database');

// Données de test pour un produit avec variantes
const testProductData = {
  shop_id: 1, // ID de la première boutique (à adapter selon votre base)
  name: 'T-Shirt Premium Test avec Variantes',
  description: 'Un magnifique t-shirt premium avec différentes tailles et couleurs pour tester les fonctionnalités de variantes de produits.',
  price: 25000,
  stock: 100,
  category: 'Mode',
  variants: JSON.stringify({
    attributes: [
      { name: 'Matière', value: 'Coton 100% bio' },
      { name: 'Origine', value: 'Made in Côte d\'Ivoire' },
      { name: 'Entretien', value: 'Lavage à 30°C' },
      { name: 'Certification', value: 'Éco-responsable' }
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    colors: ['Rouge', 'Bleu Marine', 'Noir', 'Blanc', 'Vert', 'Gris'],
    brand: 'TestBrand Premium',
    mainImage: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop'
    ],
    isActive: true
  }),
  image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop'
};

async function createTestProduct() {
  try {
    console.log('🧪 CRÉATION DE PRODUITS DE TEST AVEC VARIANTES');
    console.log('=============================================\n');

    // Vérifier d'abord s'il y a des boutiques disponibles
    console.log('1️⃣ Vérification des boutiques disponibles...');
    const [shops] = await pool.query('SELECT id, name, seller_id FROM shops WHERE is_active = 1 LIMIT 1');

    let shopId;
    if (shops.length === 0) {
      console.log('❌ Aucune boutique active trouvée. Création d\'une boutique de test...');

      // Créer une boutique de test
      const [shopResult] = await pool.query(
        'INSERT INTO shops (seller_id, name, description, address) VALUES (?, ?, ?, ?)',
        [1, 'Boutique Test Premium', 'Boutique de test pour les variantes', 'Pointe-Noire, République du Congo']
      );

      shopId = shopResult.insertId;
      console.log('✅ Boutique de test créée avec ID:', shopId);
    } else {
      shopId = shops[0].id;
      console.log('✅ Boutique trouvée:', shops[0].name, '(ID:', shopId + ')');
    }

    // Supprimer les produits de test existants
    console.log('\n2️⃣ Nettoyage des données de test existantes...');
    await pool.query('DELETE FROM products WHERE name LIKE ?', ['%Test T-Shirt%']);
    console.log('✅ Anciens produits de test supprimés');

    // Produits de test avec variantes
    const testProducts = [
      {
        name: 'T-Shirt Premium Test avec Variantes',
        description: 'Un magnifique t-shirt premium avec différentes tailles et couleurs pour tester les fonctionnalités de variantes de produits.',
        price: 25000,
        stock: 100,
        category: 'Mode',
        variants: JSON.stringify({
          attributes: [
            { name: 'Matière', value: 'Coton 100% bio' },
            { name: 'Origine', value: 'Made in Côte d\'Ivoire' },
            { name: 'Entretien', value: 'Lavage à 30°C' },
            { name: 'Certification', value: 'Éco-responsable' }
          ],
          sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
          colors: ['Rouge', 'Bleu Marine', 'Noir', 'Blanc', 'Vert', 'Gris'],
          brand: 'TestBrand Premium',
          mainImage: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
          images: [
            'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop',
            'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop',
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop'
          ],
          isActive: true
        }),
        image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop'
      },
      {
        name: 'T-Shirt Sport Performance',
        description: 'T-shirt technique pour le sport avec tissu respirant et protection UV.',
        price: 35000,
        stock: 75,
        category: 'Mode',
        variants: JSON.stringify({
          attributes: [
            { name: 'Matière', value: 'Polyester recyclé' },
            { name: 'Technologie', value: 'Respirant et anti-UV' },
            { name: 'Origine', value: 'Made in Côte d\'Ivoire' }
          ],
          sizes: ['S', 'M', 'L', 'XL', 'XXL'],
          colors: ['Bleu', 'Rouge', 'Noir', 'Blanc'],
          brand: 'SportPro',
          mainImage: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop',
          images: [
            'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop',
            'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop'
          ],
          isActive: true
        }),
        image: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop'
      },
      {
        name: 'T-Shirt Vintage Retro',
        description: 'T-shirt vintage avec design rétro authentique des années 80.',
        price: 28000,
        stock: 50,
        category: 'Mode',
        variants: JSON.stringify({
          attributes: [
            { name: 'Style', value: 'Vintage 80s' },
            { name: 'Matière', value: 'Coton peigné' },
            { name: 'Impression', value: 'Teinture réactive' }
          ],
          sizes: ['S', 'M', 'L', 'XL'],
          colors: ['Noir', 'Blanc', 'Gris'],
          brand: 'RetroStyle',
          mainImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop',
          images: [
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop',
            'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop'
          ],
          isActive: true
        }),
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop'
      },
      {
        name: 'T-Shirt Casual Décontracté',
        description: 'T-shirt casual parfait pour un look décontracté au quotidien.',
        price: 22000,
        stock: 120,
        category: 'Mode',
        variants: JSON.stringify({
          attributes: [
            { name: 'Confort', value: 'Coupe ample' },
            { name: 'Matière', value: 'Coton doux' },
            { name: 'Style', value: 'Casual' }
          ],
          sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
          colors: ['Blanc', 'Gris', 'Bleu Clair', 'Rose'],
          brand: 'CasualWear',
          mainImage: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop',
          images: [
            'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop'
          ],
          isActive: true
        }),
        image: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop'
      }
    ];

    // Créer tous les produits de test
    console.log('\n3️⃣ Création des produits avec variantes...');
    const createdProducts = [];

    for (let i = 0; i < testProducts.length; i++) {
      const productData = testProducts[i];
      console.log(`   Création du produit ${i + 1}/${testProducts.length}: ${productData.name}`);

      const [result] = await pool.query(
        'INSERT INTO products (shop_id, name, description, price, stock, category, variants, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          shopId,
          productData.name,
          productData.description,
          productData.price,
          productData.stock,
          productData.category,
          productData.variants,
          productData.image
        ]
      );

      createdProducts.push({
        id: result.insertId,
        name: productData.name,
        price: productData.price
      });

      console.log(`   ✅ Produit créé avec ID: ${result.insertId}`);
    }

    console.log('\n4️⃣ Vérification de la création...');
    for (const product of createdProducts) {
      const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [product.id]);

      if (products.length > 0) {
        const dbProduct = products[0];
        console.log(`\n📦 Produit "${dbProduct.name}" (ID: ${product.id}):`);
        console.log(`   💰 Prix: ${dbProduct.price} F CFA`);
        console.log(`   📦 Stock: ${dbProduct.stock}`);

        // Parser et afficher les variantes
        if (dbProduct.variants) {
          try {
            const variants = typeof dbProduct.variants === 'string'
              ? JSON.parse(dbProduct.variants)
              : dbProduct.variants;

            console.log(`   🎨 Tailles: ${variants.sizes?.length || 0}`);
            console.log(`   🎨 Couleurs: ${variants.colors?.length || 0}`);
            console.log(`   📋 Attributs: ${variants.attributes?.length || 0}`);
            console.log(`   🖼️ Images: ${variants.images?.length || 0}`);
          } catch (parseError) {
            console.log(`   ⚠️ Erreur parsing variantes`);
          }
        }
      }
    }

    console.log('\n🎉 PRODUITS DE TEST CRÉÉS AVEC SUCCÈS !');
    console.log('=======================================');
    console.log('📋 RÉSUMÉ:');
    console.log(`   • ${createdProducts.length} produits créés`);
    console.log('   • Tous dans la catégorie "Mode"');
    console.log('   • Avec variantes complètes (tailles, couleurs, attributs)');

    console.log('\n🚀 PRÊT POUR LES TESTS !');
    console.log('========================');
    console.log('1. Allez sur http://localhost:5173');
    console.log('2. Cherchez "T-Shirt Premium Test avec Variantes"');
    console.log('3. Cliquez sur son image');
    console.log('4. Admirez les variantes ET les produits similaires en bas !');

  } catch (error) {
    console.error('\n❌ ERREUR lors de la création des produits de test:', error);
    console.error('Détails:', error.message);

    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('\n💡 La base de données n\'est pas initialisée. Lancez d\'abord:');
      console.log('   npm run db:migrate');
      console.log('   npm run db:seed');
    }
  } finally {
    // Fermer la connexion à la base de données
    if (pool) {
      await pool.end();
    }
  }
}

// Exécution du script
if (require.main === module) {
  createTestProduct().catch(console.error);
}

module.exports = { createTestProduct };