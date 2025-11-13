const { cleanInvalidNotifications } = require('../services/adminNotificationService');

/**
 * Script pour nettoyer les notifications avec JSON invalide
 * 
 * Usage: node backend/scripts/cleanInvalidNotifications.js
 */

async function runCleanup() {
  console.log('🧹 Démarrage du nettoyage des notifications invalides...\n');
  
  try {
    const deletedCount = await cleanInvalidNotifications();
    
    console.log('\n✅ Nettoyage terminé!');
    console.log(`📊 Résultat: ${deletedCount} notification(s) invalide(s) supprimée(s)\n`);
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Erreur lors du nettoyage:', error);
    process.exit(1);
  }
}

// Exécuter le nettoyage
runCleanup();
