const pool = require('./config/database');

async function addPromotions() {
  try {
    console.log('🔍 Vérification des produits existants...\n');
    
    // 1. Vérifier les produits actuels
    const [products] = await pool.query(`
      SELECT id, name, price, promotionalPrice 
      FROM products 
      ORDER BY id 
      LIMIT 10
    `);
    
    console.log('📦 Premiers 10 produits:');
    products.forEach(p => {
      console.log(`  - ID ${p.id}: ${p.name} | Prix: ${p.price} | Promo: ${p.promotionalPrice || 'Aucune'}`);
    });
    
    // 2. Ajouter des promotions (20% de réduction) aux produits existants
    console.log('\n💰 Ajout de promotions (20% de réduction)...');
    const [result] = await pool.query(`
      UPDATE products 
      SET promotionalPrice = ROUND(price * 0.80, 2)
      WHERE id IN (13, 14, 15, 16, 17, 18, 19, 20)
      AND (promotionalPrice IS NULL OR promotionalPrice = 0)
    `);
    
    console.log(`✅ ${result.affectedRows} produit(s) mis à jour avec des prix promotionnels\n`);
    
    // 3. Vérifier les résultats
    const [promoProducts] = await pool.query(`
      SELECT 
        id, 
        name, 
        price, 
        promotionalPrice,
        ROUND(((price - promotionalPrice) / price) * 100, 0) as discount
      FROM products
      WHERE promotionalPrice IS NOT NULL AND promotionalPrice > 0
      ORDER BY id
      LIMIT 10
    `);
    
    console.log('🎉 Produits avec promotions actives:');
    promoProducts.forEach(p => {
      console.log(`  - ID ${p.id}: ${p.name}`);
      console.log(`    Prix normal: ${p.price} F CFA`);
      console.log(`    Prix promo: ${p.promotionalPrice} F CFA (-${p.discount}%)\n`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error);
    process.exit(1);
  }
}

addPromotions();
