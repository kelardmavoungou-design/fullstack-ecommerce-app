#!/usr/bin/env node

/**
 * Script pour vérifier que le schéma de base de données est correct
 * pour le système d'approbation vendeur
 */

const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkDatabaseSchema() {
  console.log('🔍 Vérification du schéma de base de données pour l\'approbation vendeur\n');
  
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
    
    // 1. Vérifier la table delivery_product_collections
    console.log('\n1. Vérification de la table delivery_product_collections...');
    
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
    
    let missingColumns = [];
    requiredColumns.forEach(col => {
      if (!existingColumns.includes(col)) {
        missingColumns.push(col);
      }
    });
    
    if (missingColumns.length > 0) {
      console.log('❌ Colonnes manquantes:', missingColumns);
      console.log('💡 Solution: Appliquer la migration');
      console.log('   cd backend && npx prisma migrate deploy');
    } else {
      console.log('✅ Toutes les colonnes d\'approbation sont présentes');
    }
    
    // 2. Vérifier les statuts de livraison
    console.log('\n2. Vérification des statuts de livraison...');
    
    const [deliveryStatuses] = await connection.execute(`
      SELECT DISTINCT status FROM deliveries LIMIT 10
    `);
    
    console.log('📊 Statuts de livraison existants:', deliveryStatuses.map(s => s.status));
    
    const hasApprovalStatus = deliveryStatuses.some(s => s.status === 'en_attente_approbation_vendeur');
    if (hasApprovalStatus) {
      console.log('✅ Statut d\'approbation vendeur trouvé');
    } else {
      console.log('⚠️  Aucune livraison en attente d\'approbation vendeur');
    }
    
    // 3. Vérifier les collections de produits
    console.log('\n3. Vérification des collections de produits...');
    
    const [collections] = await connection.execute(`
      SELECT COUNT(*) as total,
             SUM(CASE WHEN seller_approved_at IS NULL THEN 1 ELSE 0 END) as pending,
             SUM(CASE WHEN seller_approved_at IS NOT NULL THEN 1 ELSE 0 END) as approved
      FROM delivery_product_collections
    `);
    
    const stats = collections[0];
    console.log('📦 Statistiques des collections:');
    console.log(`   Total: ${stats.total}`);
    console.log(`   En attente: ${stats.pending}`);
    console.log(`   Approuvées: ${stats.approved}`);
    
    // 4. Vérifier les livraisons récentes
    console.log('\n4. Livraisons récentes...');
    
    const [recentDeliveries] = await connection.execute(`
      SELECT d.id, d.status, d.assigned_at, o.id as order_id
      FROM deliveries d
      JOIN orders o ON d.order_id = o.id
      ORDER BY d.assigned_at DESC
      LIMIT 5
    `);
    
    if (recentDeliveries.length > 0) {
      console.log('📋 Livraisons récentes:');
      recentDeliveries.forEach(delivery => {
        console.log(`   ID: ${delivery.id}, Statut: ${delivery.status}, Commande: ${delivery.order_id}, Assignée: ${delivery.assigned_at}`);
      });
    } else {
      console.log('⚠️  Aucune livraison trouvée');
    }
    
    // 5. Test de l'API d'approbation
    console.log('\n5. Test de l\'API d\'approbation...');
    
    if (recentDeliveries.length > 0) {
      const testDeliveryId = recentDeliveries[0].id;
      console.log(`🧪 Test avec la livraison ${testDeliveryId}`);
      
      const [approvalTest] = await connection.execute(`
        SELECT COUNT(*) as pending_count
        FROM delivery_product_collections
        WHERE delivery_id = ? 
        AND status = 'pending' 
        AND seller_approval_required = true 
        AND seller_approved_at IS NULL
      `, [testDeliveryId]);
      
      const pendingCount = approvalTest[0].pending_count;
      console.log(`📊 Produits en attente d'approbation: ${pendingCount}`);
      
      if (pendingCount > 0) {
        console.log('✅ Test d\'approbation: La livraison nécessite une approbation');
      } else {
        console.log('ℹ️  Test d\'approbation: Aucune approbation requise pour cette livraison');
      }
    }
    
    console.log('\n🎯 Résumé de la vérification:');
    if (missingColumns.length === 0) {
      console.log('✅ Schéma de base de données correct');
      console.log('✅ Système d\'approbation prêt à être testé');
    } else {
      console.log('❌ Schéma incomplet - Migration requise');
      console.log('💡 Exécuter: cd backend && npx prisma migrate deploy');
    }
    
  } catch (error) {
    console.error('💥 Erreur lors de la vérification:', error.message);
    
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

// Exécuter la vérification
checkDatabaseSchema().then(() => {
  console.log('\n🏁 Vérification terminée');
  process.exit(0);
}).catch(error => {
  console.error('💥 Erreur fatale:', error);
  process.exit(1);
});
