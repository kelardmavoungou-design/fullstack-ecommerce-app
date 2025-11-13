# 🚀 Guide Rapide - Système de Notifications Livreur

## ⚡ Démarrage en 3 minutes

### 1. Tester la Démo

```tsx
// Dans App.tsx ou votre fichier de routing
import { DeliveryNotificationDemo } from './components/DeliveryNotificationDemo';

function App() {
  return <DeliveryNotificationDemo />;
}
```

Ouvrez votre navigateur et testez toutes les fonctionnalités !

---

### 2. Intégrer dans votre Dashboard Livreur

#### Option A : Ajouter le bouton flottant (recommandé)

```tsx
// Dans DeliveryDashboard.tsx
import { DeliveryNotificationCenter } from './components/DeliveryNotificationCenter';

function DeliveryDashboard() {
  return (
    <div>
      {/* Votre contenu existant */}
      <h1>Dashboard Livreur</h1>
      {/* ... */}
      
      {/* Ajouter à la fin - Bouton flottant en bas à droite */}
      <DeliveryNotificationCenter />
    </div>
  );
}
```

#### Option B : Badge dans la navbar

```tsx
import { useDeliveryNotifications } from '../hooks/useDeliveryNotifications';
import { Bell } from 'lucide-react';

function NavBar() {
  const { unreadCount } = useDeliveryNotifications();
  
  return (
    <nav>
      <button className="relative">
        <Bell />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5">
            {unreadCount}
          </span>
        )}
      </button>
    </nav>
  );
}
```

---

### 3. Envoyer des Notifications

```tsx
import { useDeliveryNotifications } from '../hooks/useDeliveryNotifications';

function YourComponent() {
  const { 
    notifyNewOrder,
    notifyCollectionReminder,
    notifyDeliveryReady,
    notifyUrgent 
  } = useDeliveryNotifications();

  // Exemple 1 : Nouvelle commande assignée
  const handleOrderAssigned = (orderData) => {
    notifyNewOrder(
      orderData.orderNumber,
      orderData.customerName,
      () => {
        // Action optionnelle au clic
        navigateTo(`/orders/${orderData.orderNumber}`);
      }
    );
  };

  // Exemple 2 : Rappel de collecte
  const handleCollectionReminder = (shopName, orderNumber) => {
    notifyCollectionReminder(shopName, orderNumber);
  };

  // Exemple 3 : Commande prête
  const handleDeliveryReady = (orderNumber, customerName) => {
    notifyDeliveryReady(orderNumber, customerName);
  };

  // Exemple 4 : Notification urgente
  const handleUrgent = () => {
    notifyUrgent(
      'Action requise!',
      'Le client demande un contact urgent',
      'CMD-12345'
    );
  };

  return (
    <div>
      <button onClick={handleOrderAssigned}>Simuler assignation</button>
    </div>
  );
}
```

---

### 4. Intégration avec WebSocket (Temps Réel)

```tsx
import { useEffect } from 'react';
import { useDeliveryNotifications } from '../hooks/useDeliveryNotifications';
import io from 'socket.io-client';

function DeliveryWebSocketHandler() {
  const { notifyNewOrder, notifyUrgent } = useDeliveryNotifications();
  
  useEffect(() => {
    const socket = io('http://localhost:4000');
    
    // Écouter les événements du serveur
    socket.on('delivery-order-assigned', (data) => {
      notifyNewOrder(
        data.orderNumber,
        data.customerName,
        () => {
          // Naviguer vers la commande
          window.location.href = `/deliveries/${data.orderNumber}`;
        }
      );
    });
    
    socket.on('delivery-urgent', (data) => {
      notifyUrgent(data.title, data.message, data.orderNumber);
    });
    
    return () => socket.close();
  }, [notifyNewOrder, notifyUrgent]);
  
  return null; // Composant invisible
}

// Dans App.tsx
function App() {
  return (
    <>
      <DeliveryWebSocketHandler />
      <YourRoutes />
    </>
  );
}
```

---

## 🎯 Tests Rapides

### Test 1 : Persistence (30 secondes)
1. Créez 3 notifications
2. Rechargez la page (F5)
3. ✅ Les notifications sont toujours là

### Test 2 : Paramètres (1 minute)
1. Cliquez sur le bouton de notification (bas droite)
2. Cliquez sur "Paramètres"
3. Désactivez le son
4. Créez une notification
5. ✅ Pas de son émis

### Test 3 : Centre de notifications (1 minute)
1. Créez 5 notifications
2. Ouvrez le centre (bouton flottant)
3. Marquez tout comme lu
4. ✅ Le compteur passe à 0

---

## 🎨 Personnalisation Rapide

### Changer les valeurs par défaut

```tsx
// Dans useDeliveryNotificationSettings.ts (ligne 10)
const DEFAULT_SETTINGS = {
  soundEnabled: false,        // ← Désactiver son par défaut
  vibrationEnabled: true,
  showToasts: true,
  maxNotifications: 100,      // ← Augmenter la limite
  durations: {
    low: 3000,                // ← 3 secondes
    medium: 5000,             // ← 5 secondes
    high: 15000               // ← 15 secondes
  },
  soundVolume: 0.5,           // ← 50% volume
  autoClose: true
};
```

### Personnaliser les couleurs

```tsx
// Dans DeliveryNotificationToast.tsx, modifier getToastConfig()
case 'new_order':
  return {
    bgColor: 'bg-purple-50',      // ← Changer la couleur
    borderColor: 'border-purple-200',
    // ...
  };
```

---

## 🔥 Exemples d'utilisation

### Exemple 1 : Page de commandes

```tsx
function OrdersPage() {
  const { notifyNewOrder } = useDeliveryNotifications();
  const navigate = useNavigate();
  
  const handleOrderClick = (order) => {
    // Notification avec navigation
    notifyNewOrder(order.number, order.customer, () => {
      navigate(`/orders/${order.id}`);
    });
  };
  
  return (
    <div>
      {orders.map(order => (
        <div key={order.id} onClick={() => handleOrderClick(order)}>
          {order.number}
        </div>
      ))}
      <DeliveryNotificationCenter />
    </div>
  );
}
```

### Exemple 2 : Notifications automatiques

```tsx
function AutoNotifications() {
  const { notifyCollectionReminder } = useDeliveryNotifications();
  const { orders } = useOrders();
  
  useEffect(() => {
    // Rappel automatique pour les commandes en attente
    const checkPendingOrders = () => {
      orders
        .filter(o => o.status === 'pending' && !o.collected)
        .forEach(order => {
          notifyCollectionReminder(order.shopName, order.number);
        });
    };
    
    // Vérifier toutes les 5 minutes
    const interval = setInterval(checkPendingOrders, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [orders, notifyCollectionReminder]);
  
  return null;
}
```

### Exemple 3 : Statistiques

```tsx
function NotificationStats() {
  const { notifications, unreadCount } = useDeliveryNotifications();
  
  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="stat">
        <div className="text-2xl font-bold">{notifications.length}</div>
        <div className="text-sm">Total</div>
      </div>
      <div className="stat">
        <div className="text-2xl font-bold">{unreadCount}</div>
        <div className="text-sm">Non lues</div>
      </div>
      <div className="stat">
        <div className="text-2xl font-bold">
          {notifications.filter(n => n.type === 'urgent').length}
        </div>
        <div className="text-sm">Urgentes</div>
      </div>
    </div>
  );
}
```

---

## 📱 Intégration Mobile

Le système fonctionne parfaitement sur mobile avec :
- ✅ Vibration pour les notifications urgentes
- ✅ Touch responsive
- ✅ Optimisé pour petits écrans

```tsx
// Détection mobile
function MobileNotifications() {
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  const { settings, toggleVibration } = useDeliveryNotificationSettings();
  
  useEffect(() => {
    if (isMobile && !settings.vibrationEnabled) {
      // Proposer d'activer la vibration sur mobile
      if (confirm('Activer la vibration pour les notifications urgentes?')) {
        toggleVibration();
      }
    }
  }, [isMobile]);
  
  return <DeliveryNotificationCenter />;
}
```

---

## ⚙️ Configuration Avancée

### Désactiver auto-close pour certaines notifications

```tsx
const { addNotification } = useDeliveryNotifications();

// Notification qui ne se ferme jamais
addNotification({
  type: 'urgent',
  title: 'Action requise',
  message: 'Cliquez pour continuer',
  priority: 'high',
  duration: 0,  // ← 0 = pas de fermeture auto
  onClick: handleAction,
  clickable: true
});
```

### Notification avec durée custom

```tsx
// Notification qui reste 30 secondes
notifyUrgent(
  'Information importante',
  'Lisez attentivement',
  'CMD-123'
);

// OU avec durée personnalisée
addNotification({
  type: 'urgent',
  title: 'Info importante',
  message: 'Message long',
  priority: 'high',
  duration: 30000  // ← 30 secondes
});
```

---

## 🐛 Dépannage Rapide

### Problème : Notifications ne persistent pas
```tsx
// Vérifier localStorage
console.log(localStorage.getItem('delivery_notifications'));
console.log(localStorage.getItem('delivery_notification_settings'));

// Nettoyer si corrompu
localStorage.removeItem('delivery_notifications');
localStorage.removeItem('delivery_unread_count');
```

### Problème : Pas de son
```tsx
const { settings } = useDeliveryNotificationSettings();
console.log('Son activé:', settings.soundEnabled);
console.log('Volume:', settings.soundVolume);

// L'audio peut être bloqué par le navigateur
// Solution : premier son après interaction utilisateur
```

### Problème : Trop de notifications
```tsx
const { clearAllNotifications, setMaxNotifications } = useDeliveryNotifications();

// Nettoyer
clearAllNotifications();

// Réduire la limite
setMaxNotifications(20);
```

---

## ✅ Checklist d'intégration

- [ ] Importer `DeliveryNotificationCenter` dans votre dashboard
- [ ] Tester l'affichage du bouton flottant
- [ ] Créer une notification de test
- [ ] Vérifier la persistence (recharger la page)
- [ ] Configurer les paramètres par défaut
- [ ] Intégrer avec votre système WebSocket
- [ ] Tester sur mobile
- [ ] Documenter pour votre équipe

---

## 🎓 Ressources

- **Documentation complète** : `DELIVERY_NOTIFICATIONS_IMPROVEMENTS.md`
- **Composant démo** : `DeliveryNotificationDemo.tsx`
- **Hook principal** : `useDeliveryNotifications.ts`
- **Paramètres** : `useDeliveryNotificationSettings.ts`

---

## 💡 Bonnes Pratiques

1. **Toujours fournir un callback onClick** pour les notifications importantes
2. **Utiliser la priorité 'high'** uniquement pour les urgences réelles
3. **Tester sur mobile** pour la vibration
4. **Limiter à 50 notifications** max pour les performances
5. **Informer l'utilisateur** des paramètres disponibles

---

Besoin d'aide ? Consultez `DELIVERY_NOTIFICATIONS_IMPROVEMENTS.md` pour plus de détails ! 🚀

