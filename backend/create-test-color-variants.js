const pool = require('./config/database');

async function createTestColorVariantsProduct() {
  try {
    console.log('🧪 CRÉATION D\'UN PRODUIT DE TEST AVEC VARIANTES COULEUR+IMAGE');
    console.log('=============================================================\n');

    // Vérifier les boutiques disponibles
    const [shops] = await pool.query('SELECT id, name FROM shops WHERE is_active = 1 LIMIT 1');
    if (shops.length === 0) {
      console.log('❌ Aucune boutique active trouvée');
      return;
    }

    const shopId = shops[0].id;
    console.log('✅ Boutique trouvée:', shops[0].name, '(ID:', shopId + ')');

    // Supprimer les anciens produits de test
    await pool.query('DELETE FROM products WHERE name LIKE ?', ['%Test Color Variants%']);
    await pool.query('DELETE FROM products WHERE name LIKE ?', ['%T-Shirt Test Color Variants%']);

    // Créer un produit avec variantes couleur+image dans le champ images
    // Chaque variante a sa propre image du produit dans cette couleur
    const colorVariants = [
      {
        color: 'Rouge',
        image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop'
      },
      {
        color: 'Bleu',
        image: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop'
      },
      {
        color: 'Noir',
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop'
      },
      {
        color: 'Blanc',
        image: 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=400&h=400&fit=crop'
      }
    ];

    const [result] = await pool.query(
      'INSERT INTO products (shop_id, name, description, price, stock, category, images, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        shopId,
        'T-Shirt Test Color Variants',
        'Produit de test avec variantes couleur + image',
        30000,
        50,
        'Mode',
        JSON.stringify(colorVariants),
        colorVariants[0].image // Image principale
      ]
    );

    console.log('✅ Produit créé avec ID:', result.insertId);
    console.log('🎨 Variantes créées:', colorVariants.length);
    console.log('📝 Données sauvegardées dans le champ images');

    // Vérifier la création
    const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    if (products.length > 0) {
      const product = products[0];
      console.log('\n📦 Produit créé:');
      console.log('   Nom:', product.name);
      console.log('   Prix:', product.price);
      console.log('   Images (JSON):', product.images);

      // Parser pour vérifier
      try {
        const parsedImages = JSON.parse(product.images);
        console.log('   ✅ Images parsées:', parsedImages.length, 'variantes');
        parsedImages.forEach((variant, idx) => {
          console.log(`      ${idx + 1}. ${variant.color}: ${variant.image.substring(0, 50)}...`);
        });
      } catch (e) {
        console.log('   ❌ Erreur parsing images');
      }
    }

    console.log('\n🎉 PRODUIT DE TEST CRÉÉ AVEC SUCCÈS !');
    console.log('=====================================');
    console.log('🚀 Pour tester:');
    console.log('1. Allez sur http://localhost:5173');
    console.log('2. Cherchez "T-Shirt Test Color Variants"');
    console.log('3. Cliquez sur son image pour voir les variantes couleur+image');

  } catch (error) {
    console.error('❌ ERREUR:', error);
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

if (require.main === module) {
  createTestColorVariantsProduct().catch(console.error);
}

module.exports = { createTestColorVariantsProduct };