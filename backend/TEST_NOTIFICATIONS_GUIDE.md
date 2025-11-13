# Guide de Test des Notifications Admin

## 🎯 Fonctionnalités Testées

### ✅ Notifications de Nouvelle Boutique
- **Backend** : `notifyAdminsNewShop()` dans `websocketService.js`
- **Frontend** : Écoute de `admin-shop-notification` dans `AdminDashboard.tsx`
- **Contrôleur** : Intégration dans `createShop()` de `sellerController.js`

## 🧪 Comment Tester

### 1. Démarrer le Backend
```bash
cd backend
npm start
```

### 2. Démarrer le Frontend
```bash
cd frontend
npm run dev
```

### 3. Se Connecter comme Admin
- Aller sur `http://localhost:5173`
- Se connecter avec un compte `superadmin`
- Aller sur le dashboard admin

### 4. Tester la Création de Boutique
- Ouvrir un autre onglet/incognito
- Se connecter comme `seller`
- Créer une nouvelle boutique
- **Résultat attendu** : Notification en temps réel dans le dashboard admin

### 5. Test Manuel avec Script
```bash
cd backend
node test-shop-notifications.js
```

## 📱 Types de Notifications Supportées

### 🏪 Nouvelle Boutique
- **Événement** : `admin-shop-notification`
- **Données** : `shopId`, `name`, `sellerName`, `description`, `category`
- **Affichage** : Icône boutique bleue, nom de la boutique, vendeur

### 📦 Nouvelle Commande
- **Événement** : `admin-new-order`
- **Données** : `orderId`, `buyerName`, `shopName`, `total`
- **Affichage** : Icône package verte, détails de la commande

### 📢 Nouvelle Campagne
- **Événement** : `admin-campaign-notification`
- **Données** : `campaignId`, `title`, `sellerName`, `budget`
- **Affichage** : Toast info

### ⚖️ Nouveau Litige
- **Événement** : `admin-dispute-notification`
- **Données** : `disputeId`, `title`, `userName`, `type`
- **Affichage** : Toast warning

## 🔧 Configuration WebSocket

### Backend
- **Port** : 4000
- **Authentification** : `authenticate` avec `userId` et `userType`
- **Connexions** : Gérées dans `adminConnections` Map

### Frontend
- **URL** : `http://localhost:4000`
- **Transport** : `['websocket', 'polling']`
- **Reconnexion** : Automatique (5 tentatives)

## 🐛 Dépannage

### Problème : Aucune notification reçue
1. Vérifier que le backend est démarré
2. Vérifier que l'admin est connecté au WebSocket
3. Vérifier les logs du backend pour les erreurs
4. Vérifier la console du navigateur

### Problème : Notification reçue mais pas affichée
1. Vérifier que `showNotificationDropdown` est `true`
2. Vérifier que `newOrderNotifications` contient les données
3. Vérifier les erreurs dans la console React

### Problème : WebSocket ne se connecte pas
1. Vérifier que le port 4000 est libre
2. Vérifier la configuration CORS
3. Vérifier les logs du serveur WebSocket

## 📊 Logs de Debug

### Backend
```javascript
console.log('🏪 Notifying admins of new shop:', shopData.name);
console.log('✅ Notified X admin(s) of new shop');
```

### Frontend
```javascript
console.log('Notification nouvelle boutique:', data);
console.log('Admin WebSocket authentifié:', data);
```

## 🎉 Résultat Attendu

Lorsqu'une boutique est créée :
1. ✅ Notification WebSocket envoyée aux admins connectés
2. ✅ Toast de succès affiché
3. ✅ Notification ajoutée à la liste des notifications
4. ✅ Compteur de notifications non lues incrémenté
5. ✅ Dashboard actualisé automatiquement
