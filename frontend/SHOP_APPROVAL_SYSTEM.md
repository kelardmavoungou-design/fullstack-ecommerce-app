# 🏪 Système d'approbation par boutique pour livreurs

## 📋 Vue d'ensemble

Cette fonctionnalité permet aux livreurs de demander l'approbation de chaque vendeur individuellement pour récupérer les produits de leur boutique, particulièrement utile pour les **commandes multi-boutiques**.

## ✨ Fonctionnalités implémentées

### 1. **Affichage groupé par boutique** 🏪
- Les produits d'une commande sont automatiquement groupés par boutique
- Chaque boutique est affichée dans une section dédiée
- Badge indiquant le nombre de boutiques si > 1
- Sous-total calculé par boutique

### 2. **Système d'approbation granulaire** ✅
Le livreur peut demander l'approbation individuellement pour chaque boutique :

#### États d'approbation :
- **en_attente** : Le livreur n'a pas encore demandé l'approbation
- **en_attente_approbation_vendeur** : Demande envoyée, en attente de réponse
- **approuvé** : Le vendeur a approuvé la récupération
- **refusé** : Le vendeur a refusé la récupération

### 3. **Interface intuitive** 🎨
- Bouton "Demander l'approbation au vendeur" pour chaque boutique
- Badges de statut colorés selon l'état
- Messages explicatifs pour chaque état
- Feedback visuel immédiat

### 4. **Notifications en temps réel** 🔔
- Le vendeur reçoit une notification WebSocket instantanée
- Le livreur est notifié du changement de statut
- Notification persistante en base de données

## 🏗️ Architecture

### Frontend

#### Nouveaux composants :

**1. ShopProductsSection.tsx**
```typescript
// Composant pour afficher les produits d'une boutique
// avec système d'approbation intégré
<ShopProductsSection
  shopId={123}
  shopName="Boutique Mode"
  sellerName="Jean Dupont"
  products={[...]}
  deliveryId={456}
  orderId="789"
  approvalStatus="en_attente"
  onRequestApproval={handleRequestApproval}
  isProcessing={false}
/>
```

**Fonctionnalités** :
- ✅ Affichage des produits avec quantité et prix
- ✅ Sous-total par boutique
- ✅ Badge de statut d'approbation
- ✅ Bouton d'action contextuel
- ✅ Messages informatifs selon le statut

**2. DeliveryOrderCard.tsx (amélioré)**
- Groupement automatique des produits par boutique avec `useMemo`
- Utilisation de `ShopProductsSection` pour chaque boutique
- Vérification si toutes les boutiques sont approuvées
- Total général de la commande

**3. DeliveryDashboard.tsx (amélioré)**
- Nouvelle fonction `handleRequestShopApproval(shopId, deliveryId, orderId)`
- Gestion des notifications par boutique
- Rechargement automatique après approbation

### Backend

#### Nouvel endpoint :

**POST** `/api/delivery/:deliveryId/request-shop-approval`

**Body** :
```json
{
  "orderId": "123",
  "deliveryId": 456,
  "shopId": 789,
  "requestType": "shop_pickup_approval"
}
```

**Réponse** :
```json
{
  "success": true,
  "message": "Demande d'approbation envoyée au vendeur de la boutique",
  "data": {
    "deliveryId": 456,
    "orderId": "123",
    "shopId": 789,
    "shopName": "Boutique Mode",
    "sellerId": 101,
    "sellerEmail": "vendeur@example.com",
    "notificationSent": true
  }
}
```

#### Contrôleur :

**requestShopApproval()** dans `deliveryController.js` :
1. Vérifie que la livraison appartient au livreur
2. Récupère les informations de la boutique
3. Crée une notification en base de données
4. Envoie une notification WebSocket au vendeur
5. Retourne les détails de la demande

## 🔄 Flux de travail complet

```
┌─────────────────────────────────────────────────────────────┐
│  ÉTAPE 1: Affichage de la commande                          │
└─────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│  Le livreur voit les produits groupés par boutique          │
│  - Boutique A: 3 produits (50 000 FCFA)                     │
│  - Boutique B: 2 produits (30 000 FCFA)                     │
│  Total: 80 000 FCFA                                         │
└─────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│  ÉTAPE 2: Demande d'approbation pour Boutique A             │
└─────────────────────────────────────────────────────────────┘
         │
         ├─ Clic sur "Demander l'approbation au vendeur"
         ├─ POST /api/delivery/{deliveryId}/request-shop-approval
         ├─ Statut → "en_attente_approbation_vendeur"
         └─ Notification WebSocket → Vendeur A
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│  ÉTAPE 3: Le vendeur A reçoit la notification               │
└─────────────────────────────────────────────────────────────┘
         │
         ├─ Notification dans l'interface vendeur
         ├─ "Le livreur souhaite récupérer les produits..."
         └─ Boutons: [Approuver] [Refuser]
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│  ÉTAPE 4: Réponse du vendeur                                │
└─────────────────────────────────────────────────────────────┘
         │
         ├─ Si approuvé → Statut "approuvé"
         └─ Si refusé → Statut "refusé"
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│  ÉTAPE 5: Le livreur est notifié du résultat                │
└─────────────────────────────────────────────────────────────┘
         │
         ├─ Actualisation automatique de l'interface
         ├─ Badge vert (approuvé) ou rouge (refusé)
         └─ Message explicatif
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│  ÉTAPE 6: Répéter pour Boutique B                           │
└─────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│  ÉTAPE 7: Récupération des produits                         │
│  Une fois toutes les boutiques approuvées                   │
└─────────────────────────────────────────────────────────────┘
```

## 🎨 Aperçu visuel

### Carte de commande avec 2 boutiques :

```
┌─────────────────────────────────────────────────────────────┐
│ Commande #123                      📦 Boutiques et Produits │
│ Client: Marie Martin                           2 boutiques  │
│                                                              │
│ ┌──────────────────────────────────────────────────────┐   │
│ │ 🏪 Boutique Mode              [⏳ En attente]        │   │
│ │ Vendeur: Jean Dupont                                 │   │
│ │                                                      │   │
│ │ 📦 Produits (2):                                     │   │
│ │  • T-shirt blanc              2x 15 000 F            │   │
│ │  • Jean bleu                  1x 25 000 F            │   │
│ │                                                      │   │
│ │ Sous-total boutique:          55 000 F CFA           │   │
│ │                                                      │   │
│ │ [🏪 Demander l'approbation au vendeur]              │   │
│ └──────────────────────────────────────────────────────┘   │
│                                                              │
│ ┌──────────────────────────────────────────────────────┐   │
│ │ 🏪 Boutique Électronique     [✅ Approuvé]           │   │
│ │ Vendeur: Sophie Laurent                              │   │
│ │                                                      │   │
│ │ 📦 Produits (1):                                     │   │
│ │  • Écouteurs Bluetooth        1x 25 000 F            │   │
│ │                                                      │   │
│ │ Sous-total boutique:          25 000 F CFA           │   │
│ │                                                      │   │
│ │ ✅ Récupération autorisée                            │   │
│ │ Le vendeur a approuvé. Vous pouvez récupérer...     │   │
│ └──────────────────────────────────────────────────────┘   │
│                                                              │
│ ┌──────────────────────────────────────────────────────┐   │
│ │ 📦 Total de la commande:           80 000 F CFA      │   │
│ └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## 🔐 Sécurité

### Vérifications côté backend :
1. ✅ Authentification obligatoire (JWT token)
2. ✅ Vérification du rôle (livreur ou superadmin)
3. ✅ Vérification que la livraison appartient au livreur
4. ✅ Vérification de l'existence de la boutique
5. ✅ Vérification de l'existence de la commande

### Notifications sécurisées :
- Notification en base de données (backup)
- Notification WebSocket si le vendeur est connecté
- Pas d'exposition de données sensibles

## 📊 Avantages

### Pour les livreurs :
1. **Clarté** : Vision claire des boutiques à visiter
2. **Organisation** : Gestion boutique par boutique
3. **Communication** : Canal direct avec chaque vendeur
4. **Traçabilité** : Historique des approbations

### Pour les vendeurs :
1. **Contrôle** : Approbation avant récupération
2. **Sécurité** : Validation de l'identité du livreur
3. **Flexibilité** : Possibilité de refuser si problème
4. **Notification** : Alerte en temps réel

### Pour la plateforme :
1. **Transparence** : Suivi précis du processus
2. **Traçabilité** : Logs de toutes les actions
3. **Satisfaction** : Meilleure expérience utilisateur
4. **Scalabilité** : Support natif du multi-boutiques

## 🚀 Utilisation

### Pour demander une approbation :

```typescript
// Dans le composant
const handleRequestShopApproval = async (shopId, deliveryId, orderId) => {
  try {
    const response = await fetch(
      `http://localhost:4000/api/delivery/${deliveryId}/request-shop-approval`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          orderId,
          deliveryId,
          shopId,
          requestType: 'shop_pickup_approval'
        })
      }
    );

    if (response.ok) {
      // Succès - notification envoyée
      // Recharger les données pour voir le nouveau statut
    }
  } catch (error) {
    console.error('Erreur:', error);
  }
};
```

## 🧪 Tests

### Scénarios à tester :

1. **Commande mono-boutique**
   - ✅ Affichage normal
   - ✅ Une seule demande d'approbation

2. **Commande multi-boutiques**
   - ✅ Groupement correct par boutique
   - ✅ Badge "X boutiques" affiché
   - ✅ Demandes d'approbation indépendantes

3. **Approbation/Refus**
   - ✅ Notification vendeur reçue
   - ✅ Changement de statut visible
   - ✅ Messages appropriés affichés

4. **Erreurs réseau**
   - ✅ Message d'erreur si échec
   - ✅ Possibilité de réessayer
   - ✅ Aucune corruption de données

## 📝 Notes techniques

### Groupement des produits :
Le groupement se fait côté frontend dans `DeliveryOrderCard` avec `useMemo` pour optimiser les performances :

```typescript
const productsByShop = useMemo(() => {
  // Grouper les items par shop_id
  const grouped = new Map();
  order.items.forEach(item => {
    const shopId = item.shop_id || order.shop_id;
    if (!grouped.has(shopId)) {
      grouped.set(shopId, { shopId, shopName, products: [] });
    }
    grouped.get(shopId).products.push(item);
  });
  return grouped;
}, [order.items]);
```

### Gestion des statuts :
Les statuts d'approbation sont stockés au niveau de la livraison mais peuvent être gérés par boutique via des métadonnées.

## 🎯 Améliorations futures

### Court terme :
- [ ] Persistance des statuts par boutique en base de données
- [ ] Historique des approbations/refus
- [ ] Raison du refus (texte libre)

### Moyen terme :
- [ ] Délai d'expiration des demandes d'approbation
- [ ] Approbation automatique pour vendeurs de confiance
- [ ] Statistiques par boutique

### Long terme :
- [ ] Géolocalisation des boutiques pour optimiser le parcours
- [ ] Planning de récupération par boutique
- [ ] Notation de la ponctualité du livreur

## 📞 Support

Pour toute question ou problème :
1. Vérifier les logs backend pour les erreurs API
2. Vérifier la console frontend pour les erreurs réseau
3. Vérifier que WebSocket est actif pour les notifications temps réel
4. Vérifier que le vendeur a bien le rôle "seller"

---

**Version** : 2.1.3  
**Date de création** : 18 octobre 2025  
**Auteur** : Système d'approbation par boutique

