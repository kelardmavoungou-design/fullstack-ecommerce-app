# Guide des Commandes Multi-Boutiques

## 📦 Vue d'ensemble

Ce système permet aux clients de créer une **seule commande** contenant des produits provenant de **plusieurs boutiques différentes**, sans modifier la structure de la base de données.

## 🔧 Fonctionnement Technique

### Structure de la Base de Données

La table `orders` conserve sa structure d'origine avec le champ `shop_id`:
- **Commandes mono-boutique**: `shop_id` contient l'ID de la boutique unique
- **Commandes multi-boutiques**: `shop_id` est `NULL`

Les informations des boutiques sont récupérées dynamiquement depuis les produits via la table `order_items`.

### Création de Commande

#### Fichier: `backend/controllers/buyerController.js`

Lors de la création d'une commande:

```javascript
// Détection automatique du type de commande
const uniqueShops = [...new Set(cartItems.map(item => item.shop_id))];
const isMultiShopOrder = uniqueShops.length > 1;

// shop_id = NULL pour multi-boutiques, sinon shop_id unique
const orderShopId = isMultiShopOrder ? null : cartItems[0].shop_id;
```

**Notifications**:
- Les administrateurs reçoivent une notification indiquant le nombre de boutiques
- **TOUS** les vendeurs impliqués reçoivent une notification pour leurs produits
- Les frais de livraison sont répartis équitablement entre les boutiques

### Récupération des Commandes

#### Pour les Administrateurs

**Fichier**: `backend/controllers/adminController.js`

```javascript
// Utilisation de LEFT JOIN pour supporter shop_id NULL
SELECT ... FROM orders o
LEFT JOIN shops s ON o.shop_id = s.id
...

// Construction dynamique de la structure "shops"
const shopsMap = new Map();
for (const item of orderItems) {
  if (!shopsMap.has(item.shop_id)) {
    shopsMap.set(item.shop_id, {
      id: item.shop_id,
      name: item.shop_name,
      address: item.shop_address,
      products: [],
      status: 'pending'
    });
  }
  shopsMap.get(item.shop_id).products.push(item.product_name);
}
order.shops = Array.from(shopsMap.values());
```

#### Pour les Acheteurs

**Fichier**: `backend/controllers/buyerController.js`

Les fonctions `getOrders()` et `getOrderById()` enrichissent automatiquement chaque commande avec:
- La liste des boutiques impliquées
- Les produits regroupés par boutique
- Les logos et adresses des boutiques

### Structure de Réponse API

```json
{
  "id": 123,
  "buyer_id": 456,
  "shop_id": null,
  "shop_name": "3 boutiques",
  "total": 25000,
  "delivery_commission": 1000,
  "items": [
    {
      "id": 1,
      "product_id": 10,
      "name": "Produit A",
      "quantity": 2,
      "price": 5000,
      "shop_id": 1,
      "shop_name": "Boutique Alpha"
    },
    {
      "id": 2,
      "product_id": 20,
      "name": "Produit B",
      "quantity": 1,
      "price": 15000,
      "shop_id": 2,
      "shop_name": "Boutique Beta"
    }
  ],
  "shops": [
    {
      "id": 1,
      "name": "Boutique Alpha",
      "address": "123 Rue Example",
      "products": ["Produit A"],
      "status": "pending"
    },
    {
      "id": 2,
      "name": "Boutique Beta",
      "address": "456 Ave Test",
      "products": ["Produit B"],
      "status": "pending"
    }
  ]
}
```

## 🎯 Avantages

### ✅ Aucune Modification de la Base de Données
- Pas de migration nécessaire
- Compatibilité ascendante garantie
- Les commandes existantes continuent de fonctionner

### ✅ Expérience Utilisateur Améliorée
- Un seul panier pour tous les produits
- Une seule commande à suivre
- Un seul paiement pour plusieurs boutiques

### ✅ Transparence pour les Vendeurs
- Chaque vendeur reçoit une notification pour ses propres produits
- Visibilité claire sur les articles à préparer
- Commission de livraison répartie équitablement

## 🔍 Cas d'Usage

### Exemple 1: Commande Simple (Mono-boutique)
```
Client ajoute:
- 2x T-shirt de "Mode Chic" (5000 FCFA chacun)
- 1x Pantalon de "Mode Chic" (15000 FCFA)

Résultat:
- shop_id = ID de "Mode Chic"
- Total: 25000 FCFA
- 1 boutique impliquée
```

### Exemple 2: Commande Multi-boutiques
```
Client ajoute:
- 2x T-shirt de "Mode Chic" (5000 FCFA chacun)
- 1x Chaussures de "Style Pro" (20000 FCFA)
- 3x Accessoires de "Bijoux Express" (2000 FCFA chacun)

Résultat:
- shop_id = NULL
- Total: 36000 FCFA
- 3 boutiques impliquées
- Frais de livraison répartis: 333 FCFA par boutique (sur 1000 FCFA)
```

## 📊 Affichage Frontend

Le frontend (AdminOrderManagement.tsx) affiche déjà correctement:
- Le nombre de boutiques dans la colonne "Boutiques"
- Les produits regroupés par boutique dans les détails
- Les statuts de collecte pour chaque boutique

## ⚠️ Points d'Attention

### Frais de Livraison
- Actuellement répartis équitablement entre toutes les boutiques
- Peut être ajusté selon la logique métier (par exemple, proportionnel au montant)

### Livreurs
- Un seul livreur est assigné à toute la commande
- Le livreur doit collecter les produits dans toutes les boutiques
- L'ordre de collecte peut être optimisé (feature future)

### Vendeurs
- Chaque vendeur ne voit que les produits de SA boutique
- Les notifications sont envoyées individuellement
- Le montant affiché est celui des produits de leur boutique uniquement

## 🚀 Évolutions Futures Possibles

1. **Optimisation des Tournées**
   - Calcul du meilleur itinéraire pour la collecte
   - Estimation du temps de livraison par boutique

2. **Frais de Livraison Dynamiques**
   - Calcul basé sur la distance et le nombre de boutiques
   - Frais proportionnels au montant de chaque boutique

3. **Suivi Détaillé**
   - Statut de collecte par boutique
   - Notifications en temps réel pour chaque étape

4. **Statistiques**
   - Analyse des commandes multi-boutiques
   - Boutiques fréquemment combinées
   - Optimisation des recommandations

## 📝 Changelog

- **Version 1.0** (2025-01-17)
  - Implémentation initiale du système multi-boutiques
  - Support de shop_id NULL pour les commandes multi-boutiques
  - Notifications pour tous les vendeurs impliqués
  - Affichage enrichi pour admin et acheteurs

## 🔧 Tests Recommandés

1. Créer une commande avec un seul produit d'une boutique
2. Créer une commande avec plusieurs produits de la même boutique
3. Créer une commande avec des produits de 2 boutiques différentes
4. Créer une commande avec des produits de 3+ boutiques différentes
5. Vérifier les notifications pour chaque vendeur
6. Vérifier l'affichage dans le dashboard admin
7. Vérifier l'affichage dans l'historique de l'acheteur

## 📞 Support

Pour toute question ou problème concernant le système multi-boutiques, consultez ce guide ou contactez l'équipe de développement.

