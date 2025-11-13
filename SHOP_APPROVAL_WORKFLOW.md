# Système de Demande d'Approbation par Boutique

## Vue d'ensemble

Ce système permet aux livreurs de demander l'approbation au vendeur de chaque boutique spécifique avant de récupérer les produits, particulièrement utile pour les commandes multi-boutiques.

## Flux de Travail

### 1. Assignation par l'Administrateur
- L'administrateur assigne une livraison à un livreur
- Le livreur reçoit une notification de la nouvelle assignation
- La commande apparaît dans l'onglet "Colis à récupérer" du tableau de bord du livreur

### 2. Vue des Boutiques par le Livreur
- Le livreur voit la commande avec les produits **groupés par boutique**
- Chaque boutique affiche :
  - Nom de la boutique
  - Nom du vendeur
  - Liste des produits à récupérer
  - Sous-total de la boutique
  - Bouton "Demander l'approbation au vendeur"
  - Statut d'approbation actuel

### 3. Demande d'Approbation pour une Boutique
Quand le livreur clique sur le bouton "Demander l'approbation au vendeur" :

**Frontend :**
- Le bouton passe en état "Envoi en cours..."
- Appel à `handleRequestShopApproval(shopId, deliveryId, orderId)`
- Une requête POST est envoyée à `/api/delivery/:deliveryId/request-shop-approval`

**Backend :**
- Création d'entrées dans `delivery_product_collections` pour chaque produit de la boutique
  - `status`: 'pending'
  - `seller_approval_required`: TRUE
- Envoi d'une notification en base de données au vendeur
- Envoi d'une notification WebSocket temps réel si le vendeur est connecté
- Retour d'une confirmation au livreur

**Résultat :**
- Le bouton disparaît
- Un message "En attente de la réponse du vendeur" s'affiche à la place
- Le statut de la boutique passe à "en_attente_approbation_vendeur"

### 4. Approbation par le Vendeur
Le vendeur reçoit la notification et peut :
- **Approuver** : Le statut passe à "approuvé", le livreur peut récupérer
- **Refuser** : Le statut passe à "refusé", avec raison du refus

### 5. Notification au Livreur
- Le livreur reçoit une notification de l'approbation ou du refus
- Le statut de la boutique est mis à jour en temps réel
- Si approuvé : Message "Récupération autorisée" s'affiche

## Structure de Données

### delivery_product_collections (Table MySQL)
```sql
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
  INDEX idx_status (status)
)
```

### Statuts d'Approbation par Boutique
- `en_attente` : Aucune demande envoyée (état initial)
- `en_attente_approbation_vendeur` : Demande envoyée, en attente de réponse
- `approuvé` : Le vendeur a approuvé la récupération
- `refusé` : Le vendeur a refusé la récupération

## Endpoints API

### POST `/api/delivery/:deliveryId/request-shop-approval`
Envoie une demande d'approbation pour une boutique spécifique.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**
```json
{
  "orderId": "12345",
  "shopId": 42,
  "deliveryId": 67,
  "requestType": "shop_pickup_approval"
}
```

**Réponse Success (200):**
```json
{
  "success": true,
  "message": "Demande d'approbation envoyée au vendeur de la boutique",
  "data": {
    "deliveryId": 67,
    "orderId": "12345",
    "shopId": 42,
    "shopName": "Boutique Mode Élégance",
    "sellerId": 15,
    "sellerEmail": "vendeur@email.com",
    "notificationSent": true
  }
}
```

### GET `/api/delivery/assigned`
Récupère les livraisons assignées avec les statuts d'approbation par boutique.

**Réponse:**
```json
{
  "deliveries": [
    {
      "id": 67,
      "status": "en_attente",
      "order": {
        "id": 12345,
        "items": [...],
        "shops": {
          "42": {
            "id": 42,
            "name": "Boutique Mode Élégance",
            "seller_name": "Jean Vendeur",
            "products": [...],
            "approvalStatus": "en_attente"
          },
          "43": {
            "id": 43,
            "name": "Boutique Électronique",
            "seller_name": "Marie Commerçante",
            "products": [...],
            "approvalStatus": "approuvé"
          }
        }
      }
    }
  ]
}
```

## Composants Frontend

### DeliveryDashboard
- Gère l'état global des commandes
- Contient `handleRequestShopApproval(shopId, deliveryId, orderId)`
- Affiche les notifications de succès/erreur

### DeliveryOrderCard
- Affiche une carte pour chaque commande
- Groupe les produits par boutique avec `useMemo`
- Rend un `ShopProductsSection` pour chaque boutique unique

### ShopProductsSection
- Affiche les détails d'une boutique spécifique
- Liste des produits de cette boutique
- Bouton "Demander l'approbation au vendeur"
- Message de statut selon l'état d'approbation
- Props :
  - `shopId`: ID de la boutique
  - `shopName`: Nom de la boutique
  - `sellerName`: Nom du vendeur
  - `products`: Array des produits de cette boutique
  - `deliveryId`: ID de la livraison
  - `orderId`: ID de la commande
  - `approvalStatus`: Statut actuel ('en_attente', 'en_attente_approbation_vendeur', 'approuvé', 'refusé')
  - `onRequestApproval`: Callback pour envoyer la demande
  - `isProcessing`: Boolean indiquant si une action est en cours

### VirtualizedOrderList
- Virtualise les listes de commandes pour les performances
- Passe `onRequestShopApproval` aux cartes de commandes

## Hook React

### useDeliveryOrders
- Utilise React Query pour fetch et cache
- Transforme les données de l'API en format utilisable
- Inclut la structure `shops` avec les statuts d'approbation
- Retourne :
  - `orders`: Array des commandes avec statuts par boutique
  - `isLoading`: État de chargement
  - `refetch`: Fonction pour recharger les données

## Améliorations Futures

1. **Notifications Push** : Intégrer les notifications push mobiles
2. **Historique** : Afficher l'historique des demandes d'approbation
3. **Temps Estimé** : Afficher le temps moyen de réponse du vendeur
4. **Chat** : Permettre au livreur et au vendeur de communiquer directement
5. **Géolocalisation** : Afficher la distance entre le livreur et la boutique
6. **Multi-approbation** : Bouton pour demander l'approbation de toutes les boutiques en une fois

## Tests

Pour tester le système :

1. Créer une commande multi-boutiques (produits de 2+ boutiques différentes)
2. Assigner un livreur à la commande (en tant qu'admin)
3. Se connecter en tant que livreur
4. Vérifier que les boutiques sont groupées correctement
5. Cliquer sur "Demander l'approbation au vendeur" pour une boutique
6. Vérifier que le bouton se transforme en message d'attente
7. Se connecter en tant que vendeur de cette boutique
8. Vérifier la réception de la notification
9. Approuver ou refuser la demande
10. Vérifier que le livreur reçoit la notification de réponse

## Dépannage

### Le bouton "Demander l'approbation" ne s'affiche pas
- Vérifier que `approvalStatus` est bien 'en_attente'
- Vérifier les données dans la console du navigateur

### Le statut ne se met pas à jour après la demande
- Vérifier que `refetchOrders()` est bien appelé après l'envoi
- Vérifier les logs du backend pour les entrées créées dans `delivery_product_collections`

### Les notifications WebSocket ne fonctionnent pas
- Vérifier que le service WebSocket est actif
- Vérifier que le vendeur est bien connecté
- Les notifications sont toujours stockées en base même si WebSocket échoue

## Sécurité

- Authentification JWT requise pour tous les endpoints
- Vérification que le livreur est bien assigné à la livraison
- Vérification que le vendeur possède bien la boutique
- Les notifications sont isolées par utilisateur

