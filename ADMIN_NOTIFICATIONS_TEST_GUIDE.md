# Guide de Test - Notifications Administrateur pour Nouvelles Commandes

## 🎯 Objectif
Tester que l'administrateur reçoit bien des notifications en temps réel lorsqu'un acheteur passe une commande.

## 📋 Prérequis

### 1. Vérifier les dépendances
```bash
# Backend
cd backend
npm list socket.io
# Doit afficher: socket.io@4.8.1 (ou version similaire)

# Frontend
cd frontend
npm list socket.io-client
# Doit afficher: socket.io-client@4.8.1 (ou version similaire)
```

### 2. Démarrer le serveur backend
```bash
cd backend
npm start
```
Vérifier dans la console que vous voyez:
- `Serveur en cours d'exécution sur le port 4000`
- `WebSocket server actif sur le port 4000`

### 3. Démarrer le frontend
```bash
cd frontend
npm run dev
```

## 🧪 Scénario de Test

### Étape 1: Connexion de l'administrateur
1. Ouvrir le navigateur à `http://localhost:5173`
2. Se connecter avec un compte administrateur (superadmin)
3. Ouvrir la console du navigateur (F12)

### Étape 2: Vérifier la connexion WebSocket
Dans la console, vous devriez voir:
```
🔌 Tentative d'initialisation WebSocket...
👤 Utilisateur: {id: X, role: 'superadmin', ...}
✅ Utilisateur admin détecté, initialisation WebSocket pour: X
🔌 WebSocket connecté avec succès
🆔 Socket ID: xxxxx
✅ Admin WebSocket authentifié: {success: true}
```

### Étape 3: Créer une commande (en tant qu'acheteur)
**Option A: Utiliser un autre navigateur/session**
1. Ouvrir un autre navigateur ou fenêtre privée
2. Se connecter en tant qu'acheteur
3. Ajouter des produits au panier
4. Passer une commande

**Option B: Utiliser un script de test**
```bash
cd backend
node create-test-order-cash.js
# ou
node create-test-order-pending.js
```

### Étape 4: Vérifier la réception de la notification

#### Dans le backend (terminal)
Vous devriez voir:
```
📦 Notifying admins of new order #123
✅ Notified 1 admin(s) of new order
```

#### Dans le frontend (navigateur admin)
1. **Console du navigateur:**
```
Nouvelle commande reçue: {
  orderId: 123,
  buyerName: "Nom Acheteur",
  shopName: "Nom Boutique",
  total: 50000,
  ...
}
```

2. **Notification Toast:**
Une notification apparaît en haut à droite avec:
- Titre: "🛒 Nouvelle commande #123"
- Description: "Nom Acheteur • Nom Boutique • 50,000 FCFA"

3. **Badge de notification:**
Le compteur de notifications non lues s'incrémente (icône cloche en haut à droite)

4. **Historique des notifications:**
Cliquer sur l'icône cloche pour voir la notification dans la liste

## 🐛 Dépannage

### Problème: WebSocket ne se connecte pas

**Symptôme:**
```
❌ Erreur de connexion WebSocket: ...
```

**Solutions:**
1. Vérifier que le backend est bien démarré sur le port 4000
2. Vérifier la console backend pour voir si le WebSocket est initialisé
3. Vérifier dans AdminDashboard.tsx ligne 376 que l'URL est correcte: `http://localhost:4000`

### Problème: Admin ne reçoit pas les notifications

**Vérifications:**
1. **L'admin est-il bien authentifié?**
   - Vérifier dans la console: `✅ Admin WebSocket authentifié`

2. **L'admin est-il connecté au moment de la création de commande?**
   - Les notifications WebSocket sont en temps réel uniquement
   - Si l'admin se connecte après, il ne verra pas les anciennes notifications

3. **Le backend envoie-t-il la notification?**
   - Vérifier la console backend: `✅ Notified X admin(s) of new order`
   - Si X = 0, aucun admin n'est connecté

### Problème: Notifications perdues après rechargement

**Solution implémentée:**
✅ Les notifications sont maintenant sauvegardées dans la base de données MySQL
✅ Elles sont automatiquement chargées depuis l'API au démarrage
✅ Elles persistent entre les sessions et les appareils
✅ Synchronisation automatique entre localStorage et la base de données

## 🔍 Logs de débogage utiles

### Dans le backend (controllers/buyerController.js)
```javascript
console.log('📦 Nouvelle commande créée:', { orderId, buyerName, shopName, total });
```

### Dans le frontend (AdminDashboard.tsx)
```javascript
console.log('🔔 État des notifications:', {
  total: newOrderNotifications.length,
  unread: unreadNotifications,
  notifications: newOrderNotifications
});
```

## ✅ Critères de réussite

Le test est réussi si:
1. ✅ L'admin se connecte et le WebSocket s'authentifie
2. ✅ Une commande est créée par un acheteur
3. ✅ L'admin reçoit une notification toast
4. ✅ Le compteur de notifications s'incrémente
5. ✅ La notification apparaît dans l'historique (icône cloche)
6. ✅ La notification persiste après rechargement de la page

## 📊 Types de notifications supportées

Le système supporte actuellement:
- ✅ **Nouvelles commandes** (`admin-new-order`)
- ✅ **Nouvelles boutiques** (`admin-shop-notification`)
- ✅ **Nouveaux utilisateurs** (`admin-user-notification`)
- ✅ **Nouvelles campagnes** (`admin-campaign-notification`)
- ✅ **Nouveaux litiges** (`admin-dispute-notification`)

## ✅ Améliorations implémentées

### Persistance en base de données
✅ Les notifications sont maintenant sauvegardées dans la table `notifications` de MySQL
✅ Chaque notification est automatiquement enregistrée lors de sa création
✅ La table supporte tous les types de notifications (commandes, boutiques, utilisateurs, campagnes, litiges)

### Endpoints API créés
✅ `GET /api/admin/notifications` - Récupérer les notifications
✅ `GET /api/admin/notifications/unread-count` - Compteur de non lues
✅ `PUT /api/admin/notifications/:id/read` - Marquer comme lue
✅ `PUT /api/admin/notifications/mark-all-read` - Tout marquer comme lu

### Fonctionnalités frontend
✅ Chargement automatique des notifications au démarrage
✅ Synchronisation temps réel via WebSocket
✅ Marquage comme lu lors du clic
✅ Persistance entre sessions et appareils
✅ Cache local pour performance (localStorage)

---

## 📝 Notes

- Les notifications WebSocket fonctionnent en temps réel pour les admins connectés
- **Nouvellement implémenté:** Toutes les notifications sont sauvegardées en base de données
- Si un admin n'est pas connecté, il verra les notifications en se connectant
- Le système utilise `localStorage` comme cache pour améliorer les performances
- Les notifications sont synchronisées entre la base de données et le localStorage

## 🧪 Test rapide avec script

Un script de test est disponible pour vérifier le système:

```bash
cd backend
node test-admin-notifications.js
```

Ce script va:
1. ✅ Créer une notification de test
2. ✅ Récupérer les notifications depuis la base
3. ✅ Afficher les dernières notifications
4. ✅ Tester le marquage comme lu
5. ✅ Afficher les statistiques

## 🔄 Nettoyage automatique

Les anciennes notifications (> 30 jours) lues peuvent être nettoyées automatiquement.
Pour nettoyer manuellement:

```javascript
const { cleanOldNotifications } = require('./services/adminNotificationService');
await cleanOldNotifications();
```

## 🌐 Endpoints API disponibles

### 1. Récupérer les notifications
```http
GET /api/admin/notifications
Authorization: Bearer {token}
Query params: ?limit=50&offset=0&unreadOnly=false&type=new_order
```

### 2. Compteur de non lues
```http
GET /api/admin/notifications/unread-count
Authorization: Bearer {token}
```

### 3. Marquer comme lue
```http
PUT /api/admin/notifications/:id/read
Authorization: Bearer {token}
```

### 4. Tout marquer comme lu
```http
PUT /api/admin/notifications/mark-all-read
Authorization: Bearer {token}
```

