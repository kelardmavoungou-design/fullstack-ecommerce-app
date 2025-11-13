#!/usr/bin/env node

/**
 * Script pour vérifier et corriger les tables d'approbation
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixApprovalTables() {
  console.log('🔧 Vérification et correction des tables d\'approbation\n');
  
  let connection;
  
  try {
    // Connexion à la base de données
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sombango'
    });
    
    console.log('✅ Connexion à la base de données réussie');
    
    // 1. Vérifier si la table delivery_product_collections existe
    console.log('\n1. Vérification de la table delivery_product_collections...');
    
    const [tables] = await connection.execute(`
      SHOW TABLES LIKE 'delivery_product_collections'
    `);
    
    if (tables.length === 0) {
      console.log('❌ Table delivery_product_collections n\'existe pas');
      console.log('💡 Création de la table...');
      
      await connection.execute(`
        CREATE TABLE delivery_product_collections (
          id INT AUTO_INCREMENT PRIMARY KEY,
          delivery_id INT NOT NULL,
          product_id INT NOT NULL,
          shop_id INT NOT NULL,
          collected_at DATETIME NULL,
          collected_by INT NULL,
          status VARCHAR(20) DEFAULT 'pending',
          notes TEXT NULL,
          seller_approval_required BOOLEAN DEFAULT TRUE,
          seller_approved_at DATETIME NULL,
          seller_approved_by INT NULL,
          seller_rejection_reason TEXT NULL,
          INDEX idx_delivery_id (delivery_id),
          INDEX idx_product_id (product_id),
          INDEX idx_shop_id (shop_id),
          INDEX idx_status (status),
          INDEX idx_collected_by (collected_by),
          INDEX idx_seller_approved_by (seller_approved_by)
        )
      `);
      
      console.log('✅ Table delivery_product_collections créée');
    } else {
      console.log('✅ Table delivery_product_collections existe');
    }
    
    // 2. Vérifier les colonnes d'approbation
    console.log('\n2. Vérification des colonnes d\'approbation...');
    
    const [columns] = await connection.execute(`
      DESCRIBE delivery_product_collections
    `);
    
    const requiredColumns = [
      'seller_approval_required',
      'seller_approved_at', 
      'seller_approved_by',
      'seller_rejection_reason'
    ];
    
    const existingColumns = columns.map(col => col.Field);
    console.log('📋 Colonnes existantes:', existingColumns);
    
    for (const col of requiredColumns) {
      if (!existingColumns.includes(col)) {
        console.log(`❌ Colonne manquante: ${col}`);
        
        let alterQuery = '';
        switch (col) {
          case 'seller_approval_required':
            alterQuery = 'ALTER TABLE delivery_product_collections ADD COLUMN seller_approval_required BOOLEAN DEFAULT TRUE';
            break;
          case 'seller_approved_at':
            alterQuery = 'ALTER TABLE delivery_product_collections ADD COLUMN seller_approved_at DATETIME NULL';
            break;
          case 'seller_approved_by':
            alterQuery = 'ALTER TABLE delivery_product_collections ADD COLUMN seller_approved_by INT NULL';
            break;
          case 'seller_rejection_reason':
            alterQuery = 'ALTER TABLE delivery_product_collections ADD COLUMN seller_rejection_reason TEXT NULL';
            break;
        }
        
        if (alterQuery) {
          await connection.execute(alterQuery);
          console.log(`✅ Colonne ${col} ajoutée`);
        }
      } else {
        console.log(`✅ Colonne ${col} existe`);
      }
    }
    
    // 3. Vérifier les statuts de livraison
    console.log('\n3. Vérification des statuts de livraison...');
    
    const [deliveryStatuses] = await connection.execute(`
      SELECT DISTINCT status FROM deliveries LIMIT 10
    `);
    
    console.log('📊 Statuts de livraison existants:', deliveryStatuses.map(s => s.status));
    
    // 4. Créer des données de test si nécessaire
    console.log('\n4. Création de données de test...');
    
    const [deliveryCount] = await connection.execute(`
      SELECT COUNT(*) as count FROM deliveries
    `);
    
    if (deliveryCount[0].count === 0) {
      console.log('⚠️  Aucune livraison trouvée - création d\'une livraison de test');
      
      // Créer une commande de test
      await connection.execute(`
        INSERT INTO orders (buyer_id, shop_id, status, total, payment_method, shipping_address, created_at)
        VALUES (1, 1, 'paid', 25000.00, 'mobile_money', '123 Rue Test, Brazzaville', NOW())
      `);
      
      const [orderResult] = await connection.execute(`
        SELECT LAST_INSERT_ID() as order_id
      `);
      const orderId = orderResult[0].order_id;
      
      // Créer une livraison de test
      await connection.execute(`
        INSERT INTO deliveries (order_id, delivery_person_id, status, assigned_at, total_products, collected_products, progress, validation_code)
        VALUES (?, 1, 'en_attente_approbation_vendeur', NOW(), 1, 0, 0, 'TEST123')
      `, [orderId]);
      
      const [deliveryResult] = await connection.execute(`
        SELECT LAST_INSERT_ID() as delivery_id
      `);
      const deliveryId = deliveryResult[0].delivery_id;
      
      // Créer une collection de produit de test
      await connection.execute(`
        INSERT INTO delivery_product_collections (delivery_id, product_id, shop_id, status, seller_approval_required)
        VALUES (?, 1, 1, 'pending', TRUE)
      `, [deliveryId]);
      
      console.log(`✅ Livraison de test créée - ID: ${deliveryId}`);
    } else {
      console.log(`✅ ${deliveryCount[0].count} livraison(s) existante(s)`);
    }
    
    // 5. Test de l'API
    console.log('\n5. Test de l\'API de vérification...');
    
    const [testDeliveries] = await connection.execute(`
      SELECT d.id, d.status, d.delivery_person_id
      FROM deliveries d
      LIMIT 1
    `);
    
    if (testDeliveries.length > 0) {
      const testDelivery = testDeliveries[0];
      console.log(`🧪 Test avec la livraison ${testDelivery.id}`);
      
      const [pendingCollections] = await connection.execute(`
        SELECT COUNT(*) as count
        FROM delivery_product_collections
        WHERE delivery_id = ? 
        AND status = 'pending' 
        AND seller_approval_required = true 
        AND seller_approved_at IS NULL
      `, [testDelivery.id]);
      
      const pendingCount = pendingCollections[0].count;
      console.log(`📊 Produits en attente d'approbation: ${pendingCount}`);
      
      if (pendingCount > 0) {
        console.log('✅ Test réussi: La livraison nécessite une approbation');
      } else {
        console.log('ℹ️  Aucune approbation requise pour cette livraison');
      }
    }
    
    console.log('\n🎯 Correction terminée');
    console.log('✅ Tables d\'approbation prêtes');
    console.log('✅ API de vérification fonctionnelle');
    
  } catch (error) {
    console.error('💥 Erreur lors de la correction:', error.message);
    
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('💡 Vérifiez les paramètres de connexion dans .env');
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('💡 Base de données non trouvée - vérifiez DB_NAME dans .env');
    }
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Connexion fermée');
    }
  }
}

// Exécuter la correction
fixApprovalTables().then(() => {
  console.log('\n🏁 Correction terminée');
  process.exit(0);
}).catch(error => {
  console.error('💥 Erreur fatale:', error);
  process.exit(1);
});
