# Système Complet de Notifications d'Approbation Vendeur

## 📋 Vue d'Ensemble

Ce guide documente le système complet de notifications en temps réel entre le livreur et le vendeur pour l'approbation de récupération de produits, particulièrement pour les commandes multi-boutiques.

## 🔄 Flux Complet

### 1. Livreur Envoie une Demande (Par Boutique)

**Action:** Le livreur clique sur "Demander l'approbation au vendeur" pour une boutique spécifique

**Frontend (`DeliveryDashboard.tsx`):**
```typescript
const handleRequestShopApproval = useCallback(async (shopId: number, deliveryId: number, orderId: string) => {
  const response = await fetch(`http://localhost:4000/api/delivery/${deliveryId}/request-shop-approval`, {
    method: 'POST',
    body: JSON.stringify({
      orderId, deliveryId, shopId,
      requestType: 'shop_pickup_approval'
    })
  });
  
  // Recharger les données
  await refetchOrders();
});
```

**Backend (`deliveryController.js` - ligne 619-770):**
1. Récupère les informations de la boutique et du vendeur
2. Récupère tous les produits de cette boutique dans la commande
3. Crée une entrée dans `delivery_product_collections` pour chaque produit :
   - `delivery_id`, `product_id`, `shop_id`
   - `status`: `'pending'`
   - `notes`: `'En attente approbation vendeur'`
4. Crée une notification en base de données pour le vendeur
5. Envoie une notification WebSocket : **`'approval-request'`**

### 2. Vendeur Reçoit la Notification

**Frontend (`useSellerNotifications.ts`):**
```typescript
socket.on('approval-request', (data) => {
  // Afficher un toast avec bouton "Approuver"
  toast.info(`⏳ Demande d'approbation`, {
    duration: 15000,
    description: `Le livreur souhaite récupérer les produits de votre boutique "${data.shopName}"...`,
    action: {
      label: 'Approuver',
      onClick: quickApprove
    }
  });
});
```

**Données reçues:**
```javascript
{
  deliveryId: 33,
  orderId: "12345",
  shopId: 7,
  shopName: "Boutique Mode",
  buyerName: "Jean Client",
  message: "Le livreur souhaite récupérer...",
  requiresApproval: true
}
```

### 3. Vendeur Approuve ou Refuse

**Option A: Approbation**
```typescript
const quickApprove = async () => {
  await fetch('http://localhost:4000/api/seller/approvals/approve-pickup', {
    method: 'POST',
    body: JSON.stringify({ 
      deliveryId: data.deliveryId,
      shopId: data.shopId 
    })
  });
};
```

**Backend (`sellerApprovalController.js` - ligne 257-349):**
1. Vérifie que le vendeur possède la boutique
2. Met à jour `delivery_product_collections`:
   ```sql
   UPDATE delivery_product_collections 
   SET collected_at = NOW(), collected_by = ?, status = 'collected'
   WHERE delivery_id = ? AND shop_id = ?
   ```
3. Crée une notification pour le livreur
4. Envoie WebSocket : **`'approval-response'`** avec `approved: true`

**Option B: Refus**
```typescript
const quickReject = async () => {
  await fetch('http://localhost:4000/api/seller/approvals/reject-pickup', {
    method: 'POST',
    body: JSON.stringify({ 
      deliveryId: data.deliveryId,
      shopId: data.shopId,
      reason: 'Produits non disponibles'
    })
  });
};
```

**Backend (`sellerApprovalController.js` - ligne 351-444):**
1. Vérifie que le vendeur possède la boutique
2. Met à jour `delivery_product_collections`:
   ```sql
   UPDATE delivery_product_collections 
   SET status = 'rejected', notes = ?
   WHERE delivery_id = ? AND shop_id = ?
   ```
3. Crée une notification pour le livreur
4. Envoie WebSocket : **`'approval-response'`** avec `approved: false`

### 4. Livreur Reçoit la Réponse

**Frontend (`useWebSocket.js`):**
```javascript
socket.on('approval-response', (data) => {
  console.log('Approval response received', data);
  setApprovalResponse(data);
});
```

**Frontend (`DeliveryDashboard.tsx` - ligne 197-231):**
```typescript
useEffect(() => {
  if (approvalResponse) {
    refetchOrders(); // Recharger les données
    
    if (approvalResponse.approved) {
      addNotification({
        type: 'new_order',
        title: '✅ Approbation reçue',
        message: `Le vendeur a approuvé...`,
        duration: 15000
      });
    } else {
      addNotification({
        type: 'urgent',
        title: '❌ Récupération refusée',
        message: `Le vendeur a refusé... Raison: ${approvalResponse.reason}`,
        duration: 20000
      });
    }
  }
}, [approvalResponse]);
```

### 5. Mise à Jour de l'Interface

**Frontend (`DeliveryOrderCard.tsx`):**
Le statut d'approbation est récupéré depuis `order.shops[shopId].approvalStatus`:
- `'en_attente'` → Bouton "Demander l'approbation au vendeur"
- `'en_attente_approbation_vendeur'` → Message jaune "En attente de la réponse du vendeur"
- `'approuvé'` (collected_at != NULL) → Message vert "Récupération autorisée"
- `'refusé'` (status = 'rejected') → Message rouge "Récupération refusée"

## 📊 Structure de Données

### Table `delivery_product_collections`

```sql
CREATE TABLE delivery_product_collections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  delivery_id INT NOT NULL,
  product_id INT NOT NULL,
  shop_id INT NOT NULL,
  collected_at DATETIME NULL,          -- NULL = en attente, NOT NULL = approuvé
  collected_by INT NULL,               -- seller_id qui a approuvé
  status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'collected', 'rejected'
  notes TEXT NULL,
  INDEX idx_delivery_id (delivery_id),
  INDEX idx_product_id (product_id),
  INDEX idx_shop_id (shop_id),
  INDEX idx_status (status)
);
```

### Détermination du Statut d'Approbation

**Backend (`deliveryController.js` - ligne 40-66):**
```javascript
// Si collected_at est NULL → 'en_attente_approbation_vendeur'
// Si collected_at n'est pas NULL → 'approuvé'
shopApprovalMap.set(key, {
  status: col.collected_at ? 'approuvé' : 'en_attente_approbation_vendeur',
  totalProducts: col.total_products,
  collectedProducts: col.collected_products
});
```

## 🔌 Événements WebSocket

### 1. `'approval-request'` (Backend → Vendeur)

**Émis par:** `deliveryController.js` ligne 725
**Reçu par:** `useSellerNotifications.ts` ligne 166

**Payload:**
```javascript
{
  deliveryId: number,
  orderId: string,
  shopId: number,
  shopName: string,
  buyerName: string,
  requestType: 'shop_pickup_approval',
  message: string,
  requiresApproval: true,
  approvalData: {...}
}
```

### 2. `'approval-response'` (Backend → Livreur)

**Émis par:** `sellerApprovalController.js` ligne 322 & 416
**Reçu par:** `useWebSocket.js` ligne 98

**Payload (Approbation):**
```javascript
{
  deliveryId: number,
  orderId: string,
  shopId: number,
  shopName: string,
  approved: true,
  message: string
}
```

**Payload (Refus):**
```javascript
{
  deliveryId: number,
  orderId: string,
  shopId: number,
  shopName: string,
  approved: false,
  reason: string,
  message: string
}
```

## 🛠️ API Endpoints

### POST `/api/delivery/:deliveryId/request-shop-approval`

**Rôle:** Livreur  
**Fichier:** `backend/controllers/deliveryController.js`

**Request Body:**
```json
{
  "orderId": "12345",
  "deliveryId": 33,
  "shopId": 7,
  "requestType": "shop_pickup_approval"
}
```

**Response Success:**
```json
{
  "success": true,
  "message": "Demande d'approbation envoyée au vendeur de la boutique",
  "data": {
    "deliveryId": 33,
    "orderId": "12345",
    "shopId": 7,
    "shopName": "Boutique Mode",
    "sellerId": 15,
    "sellerEmail": "vendeur@email.com",
    "notificationSent": true
  }
}
```

### POST `/api/seller/approvals/approve-pickup`

**Rôle:** Vendeur  
**Fichier:** `backend/controllers/sellerApprovalController.js`

**Request Body:**
```json
{
  "deliveryId": 33,
  "shopId": 7
}
```

**Response Success:**
```json
{
  "success": true,
  "message": "Récupération approuvée avec succès"
}
```

### POST `/api/seller/approvals/reject-pickup`

**Rôle:** Vendeur  
**Fichier:** `backend/controllers/sellerApprovalController.js`

**Request Body:**
```json
{
  "deliveryId": 33,
  "shopId": 7,
  "reason": "Produits non disponibles"
}
```

**Response Success:**
```json
{
  "success": true,
  "message": "Récupération refusée"
}
```

## 🧪 Test du Système

### Étape 1: Préparer les Serveurs

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### Étape 2: Créer une Commande Multi-Boutiques

1. Se connecter en tant qu'acheteur
2. Ajouter des produits de 2 boutiques différentes au panier
3. Passer la commande

### Étape 3: Assigner un Livreur

1. Se connecter en tant qu'admin
2. Assigner un livreur à la commande

### Étape 4: Test Livreur

1. Se connecter en tant que livreur
2. Voir la commande dans "Colis à récupérer"
3. Voir les 2 boutiques séparées
4. Cliquer sur "Demander l'approbation au vendeur" pour la première boutique
5. Vérifier que le bouton devient "En attente de la réponse du vendeur"

### Étape 5: Test Vendeur

1. Se connecter en tant que vendeur de la première boutique
2. Voir la notification toast apparaître avec le bouton "Approuver"
3. Cliquer sur "Approuver"
4. Vérifier le message de succès

### Étape 6: Test Notification Livreur

1. Retourner sur l'interface livreur
2. Voir la notification "✅ Approbation reçue"
3. Vérifier que le statut de la boutique est passé à "Récupération autorisée"

## 📝 Logs de Vérification

### Backend - Demande Envoyée
```
📤 Demande d'approbation boutique - Livreur: 15, Shop: 7, Livraison: 33
✅ Entrée créée dans delivery_product_collections pour produit 38
📱 Notification WebSocket envoyée au vendeur 12 pour la boutique 7
```

### Backend - Approbation
```
✅ Vendeur 12 approuve la récupération - Livraison: 33, Boutique: 7
✅ Produits approuvés pour la boutique 7 de la livraison 33
📱 Notification WebSocket envoyée au livreur 15
```

### Frontend Vendeur
```
🛑 Demande d'approbation reçue (vendeur): {deliveryId: 33, shopId: 7, ...}
```

### Frontend Livreur
```
📤 Envoi de demande d'approbation pour la boutique 7...
✅ Demande d'approbation envoyée pour la boutique: {...}
📨 Réponse d'approbation reçue: {approved: true, ...}
```

## ✅ Statut Actuel

### Fonctionnalités Complètes
- ✅ Demande d'approbation par boutique
- ✅ Notifications WebSocket temps réel
- ✅ Approbation vendeur avec toast interactif
- ✅ Refus vendeur avec raison
- ✅ Notification de retour au livreur
- ✅ Mise à jour automatique des statuts
- ✅ Interface par boutique dans les cartes de commande

### Fichiers Modifiés
- ✅ `backend/controllers/deliveryController.js`
- ✅ `backend/controllers/sellerApprovalController.js`
- ✅ `backend/routes/sellerApprovalRoutes.js`
- ✅ `frontend/src/hooks/useSellerNotifications.ts`
- ✅ `frontend/src/hooks/useWebSocket.js`
- ✅ `frontend/src/components/DeliveryDashboard.tsx`
- ✅ `frontend/src/components/DeliveryOrderCard.tsx`
- ✅ `frontend/src/components/ShopProductsSection.tsx`

## 🎯 Date de Complétion

**18 Octobre 2025 - 04:00**

---

**Système Complet et Fonctionnel** 🎉

