# Guide du Système d'Approbation Vendeur

## 🎯 Objectif

Le livreur ne peut plus récupérer un colis sans l'accord explicite du vendeur de la boutique et du produit. Ce système garantit une validation en deux étapes pour chaque récupération.

## 🔄 Nouveau Workflow

### 1. Création de Commande
```
Client passe commande → Commande créée avec statut "paid"
```

### 2. Assignation Livraison
```
Admin assigne livreur → Livraison créée avec statut "en_attente_approbation_vendeur"
Collections de produits créées avec seller_approval_required = true
```

### 3. Approbation Vendeur
```
Vendeur reçoit notification → Vendeur approuve/rejette chaque produit → Statut mis à jour
```

### 4. Récupération Livreur
```
Toutes approbations validées → Statut livraison = "en_attente" → Livreur peut collecter
```

## 🗄️ Modifications Base de Données

### Nouveaux Champs - `delivery_product_collections`
- `seller_approval_required` (BOOLEAN, default: true)
- `seller_approved_at` (DATETIME, nullable)
- `seller_approved_by` (INT, nullable, référence vers users.id)
- `seller_rejection_reason` (TEXT, nullable)

### Nouveaux Statuts - `deliveries_status`
- `en_attente_approbation_vendeur` : Livraison en attente d'approbation du vendeur

### Nouveaux Statuts - `orders_status`
- `awaiting_seller_approval` : Commande en attente d'approbation du vendeur

## 🛠️ Nouvelles APIs

### Backend Routes - `/api/seller/approvals/`

#### GET `/pending`
Récupère les approbations en attente pour un vendeur
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "deliveryId": 123,
      "productId": 456,
      "product": {
        "name": "Produit ABC",
        "price": 15000
      },
      "deliveryPerson": {
        "full_name": "Jean Livreur",
        "phone_number": "+2250708091011"
      },
      "status": "pending"
    }
  ]
}
```

#### POST `/approve`
Approuve ou rejette une collection
```json
{
  "collectionId": 1,
  "approved": true, // ou false
  "rejectionReason": "Produit endommagé" // si approved = false
}
```

#### GET `/history`
Récupère l'historique des approbations
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "productName": "Produit ABC",
      "approved": true,
      "approvedAt": "2024-01-01T10:00:00Z",
      "deliveryPerson": {
        "full_name": "Jean Livreur"
      }
    }
  ]
}
```

#### POST `/approve-all`
Approuve toutes les collections d'une livraison
```json
{
  "deliveryId": 123
}
```

## 🎨 Interface Vendeur

### Composant: `SellerApprovalDashboard`
- **Onglet "En Attente"** : Liste des produits à approuver
- **Onglet "Historique"** : Historique des approbations passées
- **Actions** : Boutons Approuver/Rejeter avec modal de raison

### Fonctionnalités
- ✅ Affichage des détails du produit et livreur
- ✅ Approubation individuelle ou en lot
- ✅ Rejet avec raison obligatoire
- ✅ Historique complet des actions
- ✅ Interface responsive et intuitive

## 🚚 Interface Livreur

### Modifications `DeliveryDashboard`
- ✅ Indication visuelle "En attente d'approbation vendeur"
- ✅ Bouton désactivé jusqu'à approbation
- ✅ Message explicatif du statut
- ✅ Couleur d'alerte (jaune/ambre)

### Statuts Affichés
- 🟡 **En attente d'approbation** : Message d'information
- 🔴 **Rejeté** : Message d'erreur avec raison
- 🟢 **Approuvé** : Bouton de collecte activé

## 🧪 Tests de Validation

### Test 1: Création de Commande
```bash
# 1. Créer une commande via l'interface client
# 2. Vérifier que la commande est créée avec statut "paid"
# 3. Assigner un livreur via l'interface admin
# 4. Vérifier que la livraison a le statut "en_attente_approbation_vendeur"
```

### Test 2: Approbation Vendeur
```bash
# 1. Se connecter en tant que vendeur
# 2. Accéder à l'interface d'approbation
# 3. Voir les produits en attente
# 4. Approuver un produit
# 5. Vérifier que le statut est mis à jour
```

### Test 3: Récupération Livreur
```bash
# 1. Se connecter en tant que livreur
# 2. Voir la commande avec message d'attente
# 3. Vendeur approuve tous les produits
# 4. Vérifier que le bouton de collecte s'active
# 5. Tester la collecte des produits
```

### Test 4: Rejet Vendeur
```bash
# 1. Vendeur rejette un produit avec raison
# 2. Vérifier que la livraison passe en statut "échoué"
# 3. Vérifier que le livreur ne peut plus collecter
```

## 🔒 Sécurité

### Validations Backend
- ✅ Vérification du rôle vendeur
- ✅ Vérification de la propriété du produit
- ✅ Validation des données d'entrée
- ✅ Gestion des transactions

### Permissions
- ✅ Seuls les vendeurs peuvent approuver leurs produits
- ✅ Seuls les livreurs assignés peuvent voir leurs livraisons
- ✅ Authentification requise pour toutes les actions

## 📱 Notifications

### Types de Notifications
- 🔔 **Nouvelle approbation** : Vendeur reçoit notification
- ✅ **Produit approuvé** : Livreur peut procéder
- ❌ **Produit rejeté** : Livreur informé du rejet
- 📦 **Livraison prête** : Tous produits approuvés

## 🚀 Déploiement

### Étapes de Déploiement
1. **Migration Base de Données**
   ```bash
   cd backend
   npx prisma migrate deploy
   ```

2. **Redémarrage Backend**
   ```bash
   npm run dev
   ```

3. **Build Frontend**
   ```bash
   cd frontend
   npm run build
   ```

4. **Test des APIs**
   ```bash
   # Tester les nouvelles routes
   curl -X GET http://localhost:4000/api/seller/approvals/pending
   ```

## 📊 Monitoring

### Métriques à Surveiller
- 📈 Nombre d'approbations en attente
- ⏱️ Temps moyen d'approbation
- ❌ Taux de rejet par vendeur
- 🚚 Impact sur les temps de livraison

### Logs Importants
- Approbations/rejets vendeur
- Erreurs de validation
- Tentatives de collecte non autorisées
- Notifications envoyées

## 🎯 Avantages du Système

### Pour les Vendeurs
- ✅ Contrôle total sur les récupérations
- ✅ Possibilité de rejeter des produits endommagés
- ✅ Traçabilité complète des approbations
- ✅ Interface simple et intuitive

### Pour les Livreurs
- ✅ Clarté sur le statut des livraisons
- ✅ Évite les conflits avec les vendeurs
- ✅ Processus de collecte sécurisé
- ✅ Notifications en temps réel

### Pour la Plateforme
- ✅ Réduction des litiges
- ✅ Amélioration de la confiance
- ✅ Processus de livraison plus professionnel
- ✅ Données de qualité pour l'analyse

## 🔧 Maintenance

### Tâches Régulières
- Nettoyage des approbations anciennes
- Vérification des performances des APIs
- Mise à jour des notifications
- Analyse des métriques de rejet

### Dépannage
- Vérifier les statuts de livraison
- Contrôler les permissions utilisateur
- Analyser les logs d'erreur
- Tester les notifications WebSocket

---

**Note** : Ce système garantit une approbation explicite du vendeur avant toute récupération de colis, améliorant la sécurité et la confiance dans le processus de livraison.
