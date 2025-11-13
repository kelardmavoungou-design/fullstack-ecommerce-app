# Correction - Affichage des Demandes d'Approbation Vendeur

## 🐛 Problème Identifié

**Symptôme:** Les demandes d'approbation envoyées par les livreurs ne s'affichaient pas dans la section "Demandes de récupération" de l'interface vendeur (OrderManagement → onglet Analytics).

**Composant:** `OrderManagement.tsx` (frontend) + `sellerApprovalController.js` (backend)

**Cause:** L'API `getApprovalRequests` utilisait l'ancien système basé sur le statut global de livraison (`d.status = 'en_attente_approbation_vendeur'`), mais le nouveau système utilise les entrées individuelles de `delivery_product_collections` par boutique.

## 🔧 Corrections Appliquées

### 1. Backend - Mise à Jour de `getApprovalRequests`

**Fichier:** `backend/controllers/sellerApprovalController.js` (lignes 205-273)

**Ancienne requête:**
```sql
SELECT ...
FROM deliveries d
WHERE d.status = 'en_attente_approbation_vendeur'
```

**Nouvelle requête:**
```sql
SELECT DISTINCT
  d.id as deliveryId,
  d.order_id as orderId,
  dpc.shop_id as shopId,
  s.name as shopName,
  COUNT(DISTINCT dpc.product_id) as productCount,
  ...
FROM delivery_product_collections dpc
JOIN deliveries d ON dpc.delivery_id = d.id
JOIN shops s ON dpc.shop_id = s.id
WHERE s.seller_id = ?
  AND dpc.status = 'pending'
  AND dpc.collected_at IS NULL
GROUP BY d.id, d.order_id, dpc.shop_id, s.name, ...
```

**Améliorations:**
- ✅ Récupère les demandes depuis `delivery_product_collections`
- ✅ Filtre par `status = 'pending'` ET `collected_at IS NULL`
- ✅ Groupe par boutique (`shop_id`)
- ✅ Compte le nombre de produits concernés
- ✅ Inclut le nom de la boutique

### 2. Frontend - Mise à Jour de l'Interface TypeScript

**Fichier:** `frontend/src/components/OrderManagement.tsx` (lignes 53-67)

**Nouvelle interface:**
```typescript
interface DeliveryApprovalRequest {
  id: number;
  deliveryId: number;
  orderId: number;
  shopId: number;        // ✅ NOUVEAU
  shopName: string;      // ✅ NOUVEAU
  deliveryPersonName: string;
  deliveryPersonPhone: string;
  orderTotal: string;
  customerName: string;
  deliveryAddress: string;
  requestedAt: string;
  productCount: number;  // ✅ NOUVEAU
  status: 'pending' | 'approved' | 'rejected';
}
```

### 3. Frontend - Mise à Jour des Fonctions d'Approbation

**Fonction `handleApproveRequest` (lignes 339-376):**

**Avant:**
```typescript
const handleApproveRequest = async (deliveryId: number, orderId: number) => {
  // ...
  body: JSON.stringify({ orderId })
}
```

**Après:**
```typescript
const handleApproveRequest = async (deliveryId: number, shopId: number, shopName: string) => {
  // ...
  const response = await fetch('http://localhost:4000/api/seller/approvals/approve-pickup', {
    // ...
    body: JSON.stringify({ deliveryId, shopId })
  });
}
```

**Fonction `handleRejectRequest` (lignes 379-415):**

**Avant:**
```typescript
const handleRejectRequest = async (deliveryId: number, orderId: number) => {
  // ...
  body: JSON.stringify({ orderId })
}
```

**Après:**
```typescript
const handleRejectRequest = async (deliveryId: number, shopId: number, shopName: string) => {
  // ...
  const response = await fetch('http://localhost:4000/api/seller/approvals/reject-pickup', {
    // ...
    body: JSON.stringify({ deliveryId, shopId, reason: 'Produits non disponibles' })
  });
}
```

### 4. Frontend - Amélioration de l'Affichage

**Fichier:** `frontend/src/components/OrderManagement.tsx` (lignes 1279-1302)

**Améliorations:**
```tsx
<div className="flex items-center space-x-2">
  <h4 className="font-semibold">Commande #{request.orderId}</h4>
  <Badge className="bg-blue-100 text-blue-700">
    {request.shopName}  {/* ✅ Afficher le nom de la boutique */}
  </Badge>
</div>
<p className="text-sm text-gray-500">
  {request.productCount} produit{request.productCount > 1 ? 's' : ''} • 
  Demandée le ...
</p>
```

**Appels de fonctions mis à jour (lignes 1348 & 1365):**
```tsx
<Button onClick={() => handleApproveRequest(
  request.deliveryId, 
  request.shopId,      // ✅ Passer shopId
  request.shopName     // ✅ Passer shopName
)}>
  Approuver
</Button>

<Button onClick={() => handleRejectRequest(
  request.deliveryId, 
  request.shopId,      // ✅ Passer shopId
  request.shopName     // ✅ Passer shopName
)}>
  Rejeter
</Button>
```

## 📊 Exemple de Données Retournées

### API Response - `GET /api/seller/approvals/approval-requests`

```json
{
  "success": true,
  "requests": [
    {
      "id": 1,
      "deliveryId": 33,
      "orderId": 49,
      "shopId": 7,
      "shopName": "Boutique Mode Élégance",
      "deliveryPersonName": "Jean Livreur",
      "deliveryPersonPhone": "+225 07 00 00 00",
      "orderTotal": "45000 F CFA",
      "customerName": "Marie Client",
      "deliveryAddress": "123 Rue Test, Brazzaville",
      "requestedAt": "2025-10-18T04:30:00.000Z",
      "productCount": 3,
      "status": "pending"
    }
  ]
}
```

## 🔍 Logs de Vérification

### Backend - Récupération des Demandes
```
📋 Récupération des demandes d'approbation pour le vendeur 12
✅ 2 demande(s) trouvée(s) pour le vendeur 12
📦 Demandes formatées: [{ deliveryId: 33, shopId: 7, ... }, ...]
```

### Backend - Approbation
```
✅ Vendeur 12 approuve la récupération - Livraison: 33, Boutique: 7
✅ Produits approuvés pour la boutique 7 de la livraison 33
📱 Notification WebSocket envoyée au livreur 15
```

### Frontend - Console
```
📤 Chargement des demandes d'approbation...
🔑 Token: Présent
📡 Réponse API: 200 OK
✅ Demandes reçues: { requests: [...] }

✅ Approbation de la récupération - Livraison: 33, Boutique: 7
✅ Approbation réussie: { success: true, message: "..." }
```

## 🧪 Test du Système

### Scénario Complet

1. **Livreur envoie une demande**
   - Interface livreur → "Colis à récupérer"
   - Cliquer sur "Demander l'approbation au vendeur" pour une boutique
   - Vérifier que le bouton devient "En attente de la réponse du vendeur"

2. **Vérification en base de données**
   ```sql
   SELECT * FROM delivery_product_collections 
   WHERE status = 'pending' AND collected_at IS NULL;
   ```
   Résultat attendu : Entrées créées pour chaque produit

3. **Vendeur voit la demande**
   - Interface vendeur → "Gestion des commandes" → Onglet "Statistiques"
   - Section "Demandes de récupération"
   - **DOIT AFFICHER** la demande avec :
     - Numéro de commande
     - Badge avec le nom de la boutique
     - Nombre de produits
     - Informations du livreur
     - Boutons "Approuver" / "Rejeter"

4. **Vendeur approuve**
   - Cliquer sur "Approuver"
   - Message toast : "Demande approuvée !"
   - La demande disparaît de la liste

5. **Livreur reçoit la notification**
   - Notification toast : "✅ Approbation reçue"
   - Le statut de la boutique passe à "Récupération autorisée" (vert)

### Requête SQL de Test

```sql
-- Vérifier qu'il y a des demandes en attente
SELECT 
  dpc.id,
  dpc.delivery_id,
  dpc.shop_id,
  s.name as shop_name,
  s.seller_id,
  dpc.status,
  dpc.collected_at,
  d.order_id
FROM delivery_product_collections dpc
JOIN shops s ON dpc.shop_id = s.id
JOIN deliveries d ON dpc.delivery_id = d.id
WHERE s.seller_id = [SELLER_ID]
  AND dpc.status = 'pending'
  AND dpc.collected_at IS NULL;
```

## ✅ Résultat Final

**Avant:**
```
Section "Demandes de récupération" : Vide
❌ Aucune demande affichée
```

**Après:**
```
Section "Demandes de récupération" : 
✅ Affiche toutes les demandes par boutique
✅ Affiche le nom de la boutique
✅ Affiche le nombre de produits
✅ Boutons d'approbation/refus fonctionnels
✅ Rechargement automatique après action
```

## 📝 Fichiers Modifiés

1. **Backend:**
   - `backend/controllers/sellerApprovalController.js` (lignes 205-273)

2. **Frontend:**
   - `frontend/src/components/OrderManagement.tsx` (lignes 53-67, 339-415, 1279-1373)

## 🎯 Date de Correction

**18 Octobre 2025 - 04:30**

---

**Problème Résolu** ✅  
Les demandes d'approbation s'affichent maintenant correctement par boutique dans l'interface vendeur.

