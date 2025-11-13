const pool = require('./config/database');

// Données de test pour un produit Casino
const casinoProductData = {
  shop_id: 1, // ID de la première boutique
  name: 'Machine à Sous Casino Premium',
  description: 'Machine à sous professionnelle avec jackpot progressif. Parfaite pour les casinos et salles de jeu. Équipée des dernières technologies de divertissement.',
  price: 2500000, // Prix de vente: 2,500,000 F CFA
  originalPrice: 3000000, // Prix barré: 3,000,000 F CFA
  promotionalPrice: 2250000, // Prix promo: 2,250,000 F CFA
  stock: 5,
  category: 'Casino',
  variants: JSON.stringify({
    attributes: [
      { name: 'Type', value: 'Machine à sous vidéo' },
      { name: 'Jackpot', value: 'Progressif' },
      { name: 'Écran', value: 'LCD 32 pouces' },
      { name: 'Monnaie', value: 'Multi-devise' },
      { name: 'Garantie', value: '2 ans pièces et main d\'œuvre' }
    ],
    sizes: [],
    colors: [],
    brand: 'CasinoTech Pro',
    mainImage: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=400&fit=crop',
    images: [
      'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1596838132731-3301c3fd4317?w=400&h=400&fit=crop',
      'https://images.unsplash.com/photo-1606189605648-3d1f8e31b6e?w=400&h=400&fit=crop'
    ],
    isActive: true,
    isOnSale: true,
    inStock: true,
    // Prix avec promotion
    price: '2 500 000 F CFA',
    originalPrice: '3 000 000 F CFA',
    promotionalPrice: '2 250 000 F CFA',
    stock: 5
  }),
  image: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=400&fit=crop'
};

async function createCasinoTestProduct() {
  try {
    console.log('🎰 CRÉATION D\'UN PRODUIT CASINO DE TEST');
    console.log('=====================================\n');

    // Vérifier d'abord s'il y a des boutiques disponibles
    console.log('1️⃣ Vérification des boutiques disponibles...');
    const [shops] = await pool.query('SELECT id, name, seller_id FROM shops WHERE is_active = 1 LIMIT 1');

    let shopId;
    if (shops.length === 0) {
      console.log('❌ Aucune boutique active trouvée. Création d\'une boutique de test...');

      // Créer une boutique de test
      const [shopResult] = await pool.query(
        'INSERT INTO shops (seller_id, name, description, address, category) VALUES (?, ?, ?, ?, ?)',
        [1, 'Casino Royal Test', 'Casino de test pour équipements de jeu', 'Pointe-Noire, République du Congo', 'Casino']
      );

      shopId = shopResult.insertId;
      console.log('✅ Boutique Casino de test créée avec ID:', shopId);
    } else {
      shopId = shops[0].id;
      console.log('✅ Boutique trouvée:', shops[0].name, '(ID:', shopId + ')');
    }

    // Supprimer les produits Casino de test existants
    console.log('\n2️⃣ Nettoyage des données de test Casino existantes...');
    await pool.query('DELETE FROM products WHERE name LIKE ?', ['%Casino%']);
    console.log('✅ Anciens produits Casino de test supprimés');

    // Créer le produit Casino avec prix et promotion
    console.log('\n3️⃣ Création du produit Casino avec prix dynamique...');
    console.log(`   🎰 Nom: ${casinoProductData.name}`);
    console.log(`   💰 Prix de vente: ${casinoProductData.price.toLocaleString()} F CFA`);
    console.log(`   💸 Prix original: ${casinoProductData.originalPrice.toLocaleString()} F CFA`);
    console.log(`   🔥 Prix promotionnel: ${casinoProductData.promotionalPrice.toLocaleString()} F CFA`);
    console.log(`   📦 Stock: ${casinoProductData.stock} unités`);
    console.log(`   🏷️ Catégorie: ${casinoProductData.category}`);

    const [result] = await pool.query(
      'INSERT INTO products (shop_id, name, description, price, stock, category, variants, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        shopId,
        casinoProductData.name,
        casinoProductData.description,
        casinoProductData.price,
        casinoProductData.stock,
        casinoProductData.category,
        casinoProductData.variants,
        casinoProductData.image
      ]
    );

    const productId = result.insertId;
    console.log(`   ✅ Produit Casino créé avec ID: ${productId}`);

    // Vérifier la création
    console.log('\n4️⃣ Vérification de la création...');
    const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [productId]);

    if (products.length > 0) {
      const dbProduct = products[0];
      console.log(`\n🎲 PRODUIT CASINO "${dbProduct.name}" (ID: ${productId}):`);
      console.log(`   💰 Prix: ${dbProduct.price} F CFA`);
      console.log(`   📦 Stock: ${dbProduct.stock}`);
      console.log(`   🏷️ Catégorie: ${dbProduct.category}`);

      // Parser et afficher les variantes avec les prix
      if (dbProduct.variants) {
        try {
          const variants = typeof dbProduct.variants === 'string'
            ? JSON.parse(dbProduct.variants)
            : dbProduct.variants;

          console.log(`   💸 Prix original (barré): ${variants.originalPrice || 'Non défini'}`);
          console.log(`   🔥 Prix promotionnel: ${variants.promotionalPrice || 'Non défini'}`);
          console.log(`   📊 En promotion: ${variants.isOnSale ? 'Oui' : 'Non'}`);
          console.log(`   📦 En stock: ${variants.inStock ? 'Oui' : 'Non'}`);
          console.log(`   🎨 Attributs: ${variants.attributes?.length || 0}`);
          console.log(`   🖼️ Images: ${variants.images?.length || 0}`);
        } catch (parseError) {
          console.log(`   ⚠️ Erreur parsing variantes`);
        }
      }
    }

    console.log('\n🎰 PRODUIT CASINO DE TEST CRÉÉ AVEC SUCCÈS !');
    console.log('============================================');
    console.log('📋 RÉSUMÉ:');
    console.log(`   • 1 produit Casino créé`);
    console.log(`   • Prix: 2,500,000 F CFA (vente)`);
    console.log(`   • Prix barré: 3,000,000 F CFA`);
    console.log(`   • Prix promo: 2,250,000 F CFA`);
    console.log(`   • Stock: 5 unités`);
    console.log(`   • En promotion: Oui`);
    console.log(`   • En stock: Oui`);

    console.log('\n🧪 PRÊT POUR LES TESTS DYNAMIQUES !');
    console.log('===================================');
    console.log('1. Allez sur http://localhost:3000');
    console.log('2. Cherchez "Machine à Sous Casino Premium"');
    console.log('3. Cliquez sur son image');
    console.log('4. Vérifiez l\'affichage des prix (normal, barré, promo)');
    console.log('5. Modifiez les prix dans l\'édition produit');
    console.log('6. Observez la sauvegarde automatique !');

    return productId;

  } catch (error) {
    console.error('\n❌ ERREUR lors de la création du produit Casino de test:', error);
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
  createCasinoTestProduct().catch(console.error);
}

module.exports = { createCasinoTestProduct };