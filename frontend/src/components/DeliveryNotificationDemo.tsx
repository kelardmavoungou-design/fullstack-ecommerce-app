import React, { useState } from 'react';
import { Bell, Package, Truck, AlertCircle, Play, Trash2, Clock } from 'lucide-react';
import { useDeliveryNotifications } from '../hooks/useDeliveryNotifications';
import { DeliveryNotificationCenter } from './DeliveryNotificationCenter';
import { DeliveryNotificationHistory } from './DeliveryNotificationHistory';

/**
 * Composant de démonstration pour tester le système de notifications livreur
 * 
 * Fonctionnalités testées :
 * 1. ✅ Persistence - Rechargez la page pour vérifier que les notifications persistent
 * 2. ✅ Limitation - Créez plusieurs notifications et vérifiez la limite
 * 3. ✅ Configuration - Testez les paramètres (son, vibration, durées)
 * 4. ✅ Centre de notifications - Testez l'historique et les actions
 */
export const DeliveryNotificationDemo: React.FC = () => {
  const {
    notifications,
    unreadCount,
    notifyNewOrder,
    notifyCollectionReminder,
    notifyDeliveryReady,
    notifyUrgent,
    clearAllNotifications
  } = useDeliveryNotifications();

  const [orderCounter, setOrderCounter] = useState(1);
  const [showHistory, setShowHistory] = useState(false);

  // Générer un numéro de commande aléatoire
  const generateOrderNumber = () => {
    const num = `CMD-${Date.now().toString().slice(-6)}`;
    setOrderCounter(prev => prev + 1);
    return num;
  };

  // Noms de clients pour la démo
  const customerNames = [
    'Jean Dupont',
    'Marie Martin',
    'Pierre Durand',
    'Sophie Bernard',
    'Luc Petit'
  ];

  const shopNames = [
    'Boutique Mode',
    'Électronique Plus',
    'Alimentation Fraîche',
    'Librairie du Centre',
    'Sports & Loisirs'
  ];

  const getRandomName = (names: string[]) => names[Math.floor(Math.random() * names.length)];

  // Tests automatiques
  const runPersistenceTest = () => {
    const orderNum = generateOrderNumber();
    notifyNewOrder(orderNum, getRandomName(customerNames));
    alert('✅ Notification créée!\n\nPour tester la persistence:\n1. Notez le nombre de notifications\n2. Rechargez la page (F5)\n3. Vérifiez que les notifications sont toujours là');
  };

  const runLimitationTest = () => {
    const count = 15;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const orderNum = generateOrderNumber();
        notifyNewOrder(orderNum, getRandomName(customerNames));
        if (i === count - 1) {
          alert(`✅ ${count} notifications créées!\n\nVérifiez dans les paramètres votre limite configurée.\nSeules les notifications les plus récentes sont conservées.`);
        }
      }, i * 100);
    }
  };

  const runSoundTest = () => {
    alert('🔊 Test du son\n\nLes 3 prochaines notifications auront des sons différents selon la priorité:\n1. Priorité haute (aigu)\n2. Priorité moyenne (moyen)\n3. Priorité basse (grave)\n\nOuvrez les paramètres pour ajuster le volume!');
    
    setTimeout(() => {
      notifyUrgent('Test priorité haute', 'Son aigu avec double bip', generateOrderNumber());
    }, 500);
    
    setTimeout(() => {
      notifyCollectionReminder(getRandomName(shopNames), generateOrderNumber());
    }, 2000);
    
    setTimeout(() => {
      notifyDeliveryReady(generateOrderNumber(), getRandomName(customerNames));
    }, 4000);
  };

  const runVibrationTest = () => {
    if (!('vibrate' in navigator)) {
      alert('❌ La vibration n\'est pas supportée sur cet appareil/navigateur');
      return;
    }
    
    alert('📳 Test de vibration\n\nVotre appareil va vibrer si:\n1. La vibration est activée dans les paramètres\n2. Vous êtes sur un appareil mobile\n3. La notification est de priorité haute');
    
    setTimeout(() => {
      notifyUrgent('Test vibration', 'Vibration activée pour priorité haute', generateOrderNumber());
    }, 500);
  };

  const runDurationTest = () => {
    alert('⏱️ Test des durées\n\n3 notifications avec durées différentes:\n1. Haute: reste plus longtemps\n2. Moyenne: durée normale\n3. Basse: disparaît rapidement\n\nVous pouvez personnaliser ces durées dans les paramètres!');
    
    setTimeout(() => {
      notifyUrgent('Durée haute (10s par défaut)', 'Cette notification reste longtemps', generateOrderNumber());
    }, 500);
    
    setTimeout(() => {
      notifyCollectionReminder(getRandomName(shopNames), generateOrderNumber());
    }, 2000);
    
    setTimeout(() => {
      notifyNewOrder(generateOrderNumber(), getRandomName(customerNames));
    }, 4000);
  };

  // Si on affiche l'historique, retourner ce composant
  if (showHistory) {
    return (
      <div>
        <div className="fixed top-4 left-4 z-50">
          <button
            onClick={() => setShowHistory(false)}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-lg hover:shadow-xl transition-all"
          >
            ← Retour à la démo
          </button>
        </div>
        <DeliveryNotificationHistory />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* En-tête */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-blue-600 rounded-xl">
                <Bell className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Démo Système de Notifications Livreur
                </h1>
                <p className="text-gray-600">
                  Testez toutes les fonctionnalités du système amélioré
                </p>
              </div>
            </div>
            
            {/* Bouton vers l'historique */}
            <button
              onClick={() => setShowHistory(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl"
            >
              <Clock className="w-5 h-5" />
              Voir l'historique
            </button>
          </div>

          {/* Statistiques */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-blue-600">{notifications.length}</div>
              <div className="text-sm text-gray-600">Total notifications</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-orange-600">{unreadCount}</div>
              <div className="text-sm text-gray-600">Non lues</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-green-600">{notifications.length - unreadCount}</div>
              <div className="text-sm text-gray-600">Lues</div>
            </div>
          </div>
        </div>

        {/* Tests rapides */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Créer des notifications */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Play className="w-5 h-5 text-blue-600" />
              Créer des notifications
            </h2>
            <div className="space-y-3">
              <button
                onClick={() => notifyNewOrder(generateOrderNumber(), getRandomName(customerNames))}
                className="w-full flex items-center gap-3 px-4 py-3 bg-orange-100 hover:bg-orange-200 text-orange-900 rounded-lg transition-colors font-medium"
              >
                <Bell className="w-5 h-5" />
                Nouvelle commande
              </button>
              
              <button
                onClick={() => notifyCollectionReminder(getRandomName(shopNames), generateOrderNumber())}
                className="w-full flex items-center gap-3 px-4 py-3 bg-blue-100 hover:bg-blue-200 text-blue-900 rounded-lg transition-colors font-medium"
              >
                <Package className="w-5 h-5" />
                Rappel de collecte
              </button>
              
              <button
                onClick={() => notifyDeliveryReady(generateOrderNumber(), getRandomName(customerNames))}
                className="w-full flex items-center gap-3 px-4 py-3 bg-green-100 hover:bg-green-200 text-green-900 rounded-lg transition-colors font-medium"
              >
                <Truck className="w-5 h-5" />
                Prêt à livrer
              </button>
              
              <button
                onClick={() => notifyUrgent('Urgence!', 'Commande prioritaire', generateOrderNumber())}
                className="w-full flex items-center gap-3 px-4 py-3 bg-red-100 hover:bg-red-200 text-red-900 rounded-lg transition-colors font-medium"
              >
                <AlertCircle className="w-5 h-5" />
                Notification urgente
              </button>

              <button
                onClick={clearAllNotifications}
                className="w-full flex items-center gap-3 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-lg transition-colors font-medium"
              >
                <Trash2 className="w-5 h-5" />
                Tout effacer
              </button>
            </div>
          </div>

          {/* Tests automatiques */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Bell className="w-5 h-5 text-purple-600" />
              Tests automatiques
            </h2>
            <div className="space-y-3">
              <button
                onClick={runPersistenceTest}
                className="w-full px-4 py-3 bg-purple-100 hover:bg-purple-200 text-purple-900 rounded-lg transition-colors font-medium text-left"
              >
                <div className="font-bold">1. Test Persistence</div>
                <div className="text-sm">Vérifier la sauvegarde après rechargement</div>
              </button>
              
              <button
                onClick={runLimitationTest}
                className="w-full px-4 py-3 bg-indigo-100 hover:bg-indigo-200 text-indigo-900 rounded-lg transition-colors font-medium text-left"
              >
                <div className="font-bold">2. Test Limitation</div>
                <div className="text-sm">Créer 15 notifications (limite à vérifier)</div>
              </button>
              
              <button
                onClick={runSoundTest}
                className="w-full px-4 py-3 bg-green-100 hover:bg-green-200 text-green-900 rounded-lg transition-colors font-medium text-left"
              >
                <div className="font-bold">3. Test Son</div>
                <div className="text-sm">Tester les différents sons et volumes</div>
              </button>
              
              <button
                onClick={runVibrationTest}
                className="w-full px-4 py-3 bg-pink-100 hover:bg-pink-200 text-pink-900 rounded-lg transition-colors font-medium text-left"
              >
                <div className="font-bold">4. Test Vibration</div>
                <div className="text-sm">Tester la vibration (mobile uniquement)</div>
              </button>

              <button
                onClick={runDurationTest}
                className="w-full px-4 py-3 bg-yellow-100 hover:bg-yellow-200 text-yellow-900 rounded-lg transition-colors font-medium text-left"
              >
                <div className="font-bold">5. Test Durées</div>
                <div className="text-sm">Comparer les durées par priorité</div>
              </button>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">📋 Guide de test</h2>
          <div className="space-y-4 text-gray-700">
            <div className="flex items-start gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">1.</span>
              <div>
                <strong>Persistence:</strong> Créez des notifications, notez leur nombre, puis rechargez la page (F5). 
                Les notifications doivent réapparaître automatiquement.
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">2.</span>
              <div>
                <strong>Limitation:</strong> Ouvrez les paramètres (icône en bas à droite → Paramètres) et configurez 
                la limite à 10. Créez ensuite 15 notifications et vérifiez que seules les 10 plus récentes sont conservées.
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">3.</span>
              <div>
                <strong>Configuration:</strong> Explorez tous les paramètres disponibles :
                <ul className="list-disc ml-5 mt-2 space-y-1">
                  <li>Activez/désactivez les sons et ajustez le volume</li>
                  <li>Testez la vibration (sur mobile)</li>
                  <li>Modifiez les durées d'affichage</li>
                  <li>Changez la limite de notifications</li>
                  <li>Désactivez la fermeture automatique</li>
                </ul>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">4.</span>
              <div>
                <strong>Centre de notifications:</strong> Cliquez sur l'icône de notification en bas à droite pour :
                <ul className="list-disc ml-5 mt-2 space-y-1">
                  <li>Voir l'historique complet</li>
                  <li>Marquer comme lu (individuellement ou tout)</li>
                  <li>Supprimer des notifications</li>
                  <li>Accéder aux paramètres</li>
                </ul>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="font-bold text-blue-600 flex-shrink-0">5.</span>
              <div>
                <strong>Réinitialisation:</strong> Pour revenir aux paramètres par défaut, 
                ouvrez les paramètres et cliquez sur "Réinitialiser aux valeurs par défaut".
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Centre de notifications */}
      <DeliveryNotificationCenter />
    </div>
  );
};

