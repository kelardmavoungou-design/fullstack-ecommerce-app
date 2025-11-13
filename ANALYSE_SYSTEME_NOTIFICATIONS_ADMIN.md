# Analyse du Système de Notifications Administrateur

## Vue d'ensemble

Le système de notifications pour l'administrateur utilise **WebSocket** pour les notifications en temps réel et **localStorage** pour la persistance des données. Il est implémenté dans `AdminDashboard.tsx`.

## Architecture du Système

### 1. États Principaux

```typescript
- newOrderNotifications: Array d'objets de notification
- unreadNotifications: Compteur de notifications non lues
- showNotificationDropdown: État d'affichage du dropdown
- showNotificationHistory: État de l'historique
- showNotificationHistoryModal: Modal d'historique
- notificationFilter: Filtre par type ('all', 'orders', 'shops', 'campaigns', 'users')
- notificationSearch: Recherche dans les notifications
- notificationDateFilter: Filtre par date ('all', 'today', 'week', 'month')
- notificationSortBy: Tri des notifications ('newest', 'oldest', 'type')
- showNotificationDetailsModal: Modal de détails
- selectedNotificationForDetails: Notification sélectionnée
- isUpdatingPriority: État de mise à jour de priorité
```

### 2. Types de Notifications Supportées

#### a) Notifications de Commandes
- **Type**: `new_order`
- **Événement WebSocket**: `admin-new-order`
- **Données**: orderId, buyerName, shopName, total
- **Action**: Actualisation du dashboard

#### b) Notifications de Campagnes
1. **Nouvelle campagne** (`new_campaign`)
   - Événement: `admin-campaign-notification`
   - Données: campaignId, title, sellerName, shopName, budget

2. **Campagne approuvée** (`campaign_approved`)
   - Événement: `admin-campaign-approved`
   - Données: campaignId, title, sellerName, shopName, status, adminName

3. **Campagne rejetée** (`campaign_rejected`)
   - Événement: `admin-campaign-rejected`
   - Données: campaignId, title, sellerName, shopName, reason, refundAmount, adminName

4. **Publicités activées** (`campaign_ads_activated`)
   - Événement: `admin-campaign-ads-activated`
   - Données: campaignId, title, sellerName, shopName, adsCount, adminName

#### c) Notifications de Boutiques
- **Type**: `new_shop`
- **Événement WebSocket**: `admin-shop-notification`
- **Données**: shopId, name, sellerName, category, description

#### d) Notifications de Litiges
- **Type**: `dispute`
- **Événement WebSocket**: `admin-dispute-notification`
- **Données**: title, etc.

## Fonctionnalités Clés

### 1. Persistance via localStorage

```typescript
// Chargement au démarrage
const [newOrderNotifications, setNewOrderNotifications] = useState<any[]>(() => {
  try {
    const saved = localStorage.getItem('admin_notifications');
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return [];
  }
});

// Sauvegarde automatique
useEffect(() => {
  localStorage.setItem('admin_notifications', JSON.stringify(newOrderNotifications));
}, [newOrderNotifications]);

// Compteur de non-lus
const [unreadNotifications, setUnreadNotifications] = useState(() => {
  try {
    const saved = localStorage.getItem('admin_unread_count');
    return saved ? parseInt(saved) : 0;
  } catch (error) {
    return 0;
  }
});
```

### 2. Connexion WebSocket

**Initialisation**:
- URL: `http://localhost:4000`
- Transports: `['polling', 'websocket']`
- Reconnection: 10 tentatives avec délai de 1000ms
- Authentification via `authenticate` avec userId et userType: 'superadmin'

**Événements écoutés**:
- `authenticated`: Confirmation d'authentification
- `connect`: Connexion établie
- `admin-new-order`: Nouvelle commande
- `admin-campaign-notification`: Nouvelle campagne
- `admin-campaign-approved`: Campagne approuvée
- `admin-campaign-rejected`: Campagne rejetée
- `admin-campaign-ads-activated`: Publicités activées
- `admin-dispute-notification`: Nouveau litige
- `admin-shop-notification`: Nouvelle boutique
- `admin-new-shop-approval-request`: Nouvelle demande d'approbation boutique
- `admin-shop-approved`: Boutique approuvée
- `admin-shop-rejected`: Boutique rejetée
- `error`: Erreurs de connexion
- `disconnect`: Déconnexion

### 3. Notifications Toast

Chaque notification déclenche un toast avec:
- **Icone**: Différents emojis selon le type
- **Message**: Description de l'événement
- **Durée**: 5000-6000ms
- **Action**: Bouton "Voir" optionnel pour les commandes

### 4. Système de Marquage comme Lu

```typescript
const markNotificationAsRead = async (notificationId: string | number) => {
  // Mise à jour locale immédiate
  setNewOrderNotifications(prev =>
    prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
  );
  
  // Décrémenter le compteur
  setUnreadNotifications(prev => Math.max(0, prev - 1));
};
```

### 5. Gestion de l'Historique

**Filtres disponibles**:
- Par type: all, orders, shops, campaigns, users
- Par date: all, today, week, month
- Par recherche: Texte libre
- Tri: newest, oldest, type

**Affichage**:
- Liste déroulante avec badges de statut
- Modal d'historique complète
- Modal de détails d'une notification spécifique

## Problèmes Identifiés et Solutions

### 1. Persistance des Données

**Problème**: Les notifications sont stockées dans `localStorage`, ce qui signifie:
- Elles persistent même après déconnexion
- Elles peuvent s'accumuler indéfiniment
- Pas de synchronisation avec la base de données

**Solution recommandée**: Implémenter une table `admin_notifications` dans la base de données.

### 2. Gestion des Doublons

**Problème**: Aucune vérification de doublons lors de l'ajout de notifications.

**Solution**: Ajouter une vérification d'ID avant l'ajout.

### 3. Nettoyage des Notifications Anciennes

**Problème**: Pas de limite sur le nombre de notifications stockées.

**Solution**: Implémenter une limite (ex: 100 notifications max) avec suppression automatique des plus anciennes.

### 4. Synchronisation Multi-Onglets

**Problème**: Le `localStorage` n'est pas synchronisé entre les onglets.

**Solution**: Utiliser `window.addEventListener('storage')` pour synchroniser.

## Recommandations d'Amélioration

### 1. Backend
- Créer une table `admin_notifications`
- Implémenter un endpoint API pour récupérer les notifications historiques
- Implémenter un endpoint pour marquer comme lu
- Ajouter un système d'archivage automatique

### 2. Frontend
- Ajouter une limite de notifications stockées
- Implémenter une barre de recherche avancée
- Ajouter des filtres de notification par priorité
- Implémenter des groupes de notifications
- Ajouter des notifications push navigateur (si supporté)

### 3. UX
- Ajouter des animations lors de l'ajout de notifications
- Implémenter un système de catégorisation visuelle
- Ajouter des actions rapides depuis les notifications
- Implémenter des notifications groupées

## Conclusion

Le système de notifications est **fonctionnel** mais pourrait bénéficier d'améliorations en termes de:
- Persistance dans la base de données
- Gestion des doublons
- Nettoyage automatique
- Synchronisation multi-onglets
- UX améliorée

