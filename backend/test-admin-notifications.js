/**
 * Script de test pour les notifications administrateur
 * Ce script crée une commande test et vérifie que les notifications sont bien créées
 */

const mysql = require('mysql2/promise');
const {
  createNewOrderNotification,
  getAdminNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} = require('./services/adminNotificationService');

require('dotenv').config();

async function testAdminNotifications() {
  console.log('='.repeat(60));
  console.log('TEST DES NOTIFICATIONS ADMINISTRATEUR');
  console.log('='.repeat(60));
  console.log('');

  try {
    // 1. Créer une notification de test
    console.log('1️⃣ Création d\'une notification de test...');
    const testOrder = {
      orderId: Math.floor(Math.random() * 10000),
      buyerName: 'Test Acheteur',
      shopName: 'Test Boutique',
      subtotal: 50000,
      deliveryCommission: 5000,
      total: 55000,
      paymentMethod: 'mobile_money',
      timestamp: new Date().toISOString()
    };

    const notifications = await createNewOrderNotification(testOrder);
    console.log(`✅ ${notifications.length} notification(s) créée(s)`);
    console.log('');

    // 2. Récupérer les notifications pour le premier admin
    console.log('2️⃣ Récupération des notifications...');
    
    // Trouver le premier admin dans la base
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sombango_2',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    const [admins] = await pool.query('SELECT id FROM users WHERE role_id = 1 LIMIT 1');
    
    if (admins.length === 0) {
      console.log('❌ Aucun administrateur trouvé dans la base de données');
      console.log('Créez un administrateur avec:');
      console.log('  node create-admin-user.js');
      return;
    }

    const adminId = admins[0].id;
    console.log(`📱 Récupération des notifications pour l'admin #${adminId}...`);

    const result = await getAdminNotifications(adminId, {
      limit: 10,
      unreadOnly: false
    });

    console.log(`✅ ${result.total} notification(s) récupérée(s)`);
    console.log(`📊 ${result.unreadCount} notification(s) non lue(s)`);
    console.log('');

    // 3. Afficher les dernières notifications
    if (result.notifications.length > 0) {
      console.log('3️⃣ Dernières notifications:');
      console.log('-'.repeat(60));
      
      result.notifications.slice(0, 5).forEach((notif, index) => {
        const icon = notif.type === 'new_order' ? '🛒' : 
                     notif.type === 'new_shop' ? '🏪' : 
                     notif.type === 'new_user' ? '👤' : 
                     notif.type === 'new_campaign' ? '📢' : '📋';
        
        console.log(`${index + 1}. ${icon} ${notif.data.message}`);
        console.log(`   ID: ${notif.id} | Lu: ${notif.isRead ? 'Oui' : 'Non'}`);
        console.log(`   Date: ${new Date(notif.createdAt).toLocaleString('fr-FR')}`);
        console.log('');
      });
    }

    // 4. Test de marquage comme lu
    if (result.notifications.length > 0 && !result.notifications[0].isRead) {
      console.log('4️⃣ Test de marquage comme lu...');
      const notifId = result.notifications[0].id;
      const success = await markNotificationAsRead(notifId, adminId);
      console.log(success ? '✅ Notification marquée comme lue' : '❌ Échec du marquage');
      console.log('');
    }

    // 5. Statistiques finales
    console.log('5️⃣ Statistiques finales:');
    const finalResult = await getAdminNotifications(adminId, { limit: 1 });
    console.log(`📊 Total de notifications: ${finalResult.total}`);
    console.log(`📊 Notifications non lues: ${finalResult.unreadCount}`);
    console.log('');

    await pool.end();

    console.log('='.repeat(60));
    console.log('✅ TEST TERMINÉ AVEC SUCCÈS');
    console.log('='.repeat(60));
    console.log('');
    console.log('Pour tester en temps réel:');
    console.log('1. Démarrer le serveur backend: npm start');
    console.log('2. Se connecter en tant qu\'admin dans le frontend');
    console.log('3. Créer une commande avec: node create-test-order-cash.js');
    console.log('4. Vérifier que la notification apparaît dans l\'admin');
    console.log('');

  } catch (error) {
    console.error('❌ Erreur lors du test:', error);
    process.exit(1);
  }
}

// Exécuter le test
testAdminNotifications()
  .then(() => {
    console.log('Script terminé');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Erreur fatale:', error);
    process.exit(1);
  });

